import assert from "node:assert/strict";
import { test } from "node:test";
import {
    RegisterService,
    RegistrationConflictError,
    InvalidRegistrationInputError,
} from "../src/services/auth/RegisterService.ts";
import { ApiError } from "../src/middlewares/errors.ts";
import { Prisma, type User } from "../generated/prisma/client.ts";
import { LogCategory, Type } from "../generated/prisma/enums.ts";

const ignoreLogs = { logEvent: async () => undefined };

test("registration passes promo_code_id to Prisma user.create", async () => {
    let createdData: Prisma.UserUncheckedCreateInput | undefined;
    const logEntries: unknown[] = [];
    const database = {
        promoCode: {
            findUnique: async ({ where }: { where: { id: number } }) => ({ id: where.id }),
        },
        user: {
            create: async ({ data }: { data: Prisma.UserUncheckedCreateInput }): Promise<User> => {
                createdData = data;
                return {
                    id: 1,
                    username: data.username,
                    email: data.email,
                    password: data.password,
                    role: data.role ?? "User",
                    wallet: null,
                    promo_code_id: data.promo_code_id ?? null,
                };
            },
        },
    };
    const register = new RegisterService(database, {
        logEvent: async (type, message, category, options) => {
            logEntries.push({ type, message, category, options });
            return undefined;
        },
    });

    await register.saveUsertoDB({
        username: "robin",
        email: "robin@example.test",
        password: "correct-horse-battery",
        promoCodeId: 7,
    });

    assert.equal(createdData?.promo_code_id, 7);
    assert.equal("promoCodeId" in (createdData ?? {}), false);
    assert.deepEqual(logEntries, [
        {
            type: Type.INFO,
            message: "Account registered",
            category: LogCategory.SURVIVOR,
            options: { userId: 1 },
        },
    ]);
});

test("registration succeeds even when the log sink fails", async () => {
    const account: User = {
        id: 8,
        username: "robin",
        email: "robin@example.test",
        password: "hashed-password",
        role: "User",
        wallet: null,
        promo_code_id: null,
    };
    const register = new RegisterService(
        {
            promoCode: { findUnique: async () => null },
            user: { create: async () => account },
        },
        { logEvent: async () => Promise.reject(new Error("log database unavailable")) },
    );
    const originalConsoleError = console.error;
    console.error = () => undefined;

    try {
        assert.deepEqual(
            await register.saveUsertoDB({
                username: "robin",
                email: "robin@example.test",
                password: "correct-horse-battery",
            }),
            account,
        );
    } finally {
        console.error = originalConsoleError;
    }
});

test("registration rejects an unknown promo code before creating the user", async () => {
    let userCreated = false;
    const register = new RegisterService(
        {
            promoCode: {
                findUnique: async () => null,
            },
            user: {
                create: async () => {
                    userCreated = true;
                    throw new Error("User creation should not be attempted");
                },
            },
        },
        ignoreLogs,
    );

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
            promoCodeId: 999,
        }),
        (error: unknown) =>
            error instanceof ApiError &&
            error.code === "INVALID_REGISTRATION_INPUT",
    );
    assert.equal(userCreated, false);
});

test("registration reports an unknown promo code as invalid input", async () => {
    const register = new RegisterService(
        {
            promoCode: {
                findUnique: async ({ where }: { where: { id: number } }) => ({ id: where.id }),
            },
            user: {
                create: async () => {
                    throw new Prisma.PrismaClientKnownRequestError(
                        "Foreign key constraint failed",
                        {
                            code: "P2003",
                            clientVersion: "test",
                        },
                    );
                },
            },
        },
        ignoreLogs,
    );

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
            promoCodeId: 999,
        }),
        (error: unknown) =>
            error instanceof InvalidRegistrationInputError &&
            error.message === "INVALID_PROMO_CODE_ID",
    );
});

test("registration keeps unique-constraint errors as conflicts", async () => {
    const register = new RegisterService(
        {
            promoCode: {
                findUnique: async () => null,
            },
            user: {
                create: async () => {
                    throw new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
                        code: "P2002",
                        clientVersion: "test",
                        meta: { target: ["email"] },
                    });
                },
            },
        },
        ignoreLogs,
    );

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
        }),
        (error: unknown) =>
            error instanceof ApiError && error.code === "EMAIL_TAKEN",
    );
});
