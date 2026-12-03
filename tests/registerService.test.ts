import assert from "node:assert/strict";
import { test } from "node:test";
import {
    InvalidRegistrationInputError,
    Register,
    RegistrationConflictError,
} from "../src/services/auth/RegisterService.ts";
import { Prisma, type User } from "../generated/prisma/client.ts";

test("registration passes promo_code_id to Prisma user.create", async () => {
    let createdData: Prisma.UserUncheckedCreateInput | undefined;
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
    const register = new Register(database);

    await register.saveUsertoDB({
        username: "robin",
        email: "robin@example.test",
        password: "correct-horse-battery",
        promo_code_id: 7,
    });

    assert.equal(createdData?.promo_code_id, 7);
    assert.equal("promoCodeId" in (createdData ?? {}), false);
});

test("registration rejects an unknown promo code before creating the user", async () => {
    let userCreated = false;
    const register = new Register({
        promoCode: {
            findUnique: async () => null,
        },
        user: {
            create: async () => {
                userCreated = true;
                throw new Error("User creation should not be attempted");
            },
        },
    });

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
            promo_code_id: 999,
        }),
        (error: unknown) =>
            error instanceof InvalidRegistrationInputError &&
            error.message === "INVALID_PROMO_CODE_ID",
    );
    assert.equal(userCreated, false);
});

test("registration reports an unknown promo code as invalid input", async () => {
    const register = new Register({
        promoCode: {
            findUnique: async ({ where }: { where: { id: number } }) => ({ id: where.id }),
        },
        user: {
            create: async () => {
                throw new Prisma.PrismaClientKnownRequestError("Foreign key constraint failed", {
                    code: "P2003",
                    clientVersion: "test",
                });
            },
        },
    });

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
            promo_code_id: 999,
        }),
        (error: unknown) =>
            error instanceof InvalidRegistrationInputError &&
            error.message === "INVALID_PROMO_CODE_ID",
    );
});

test("registration keeps unique-constraint errors as conflicts", async () => {
    const register = new Register({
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
    });

    await assert.rejects(
        register.saveUsertoDB({
            username: "robin",
            email: "robin@example.test",
            password: "correct-horse-battery",
        }),
        (error: unknown) =>
            error instanceof RegistrationConflictError && error.message === "EMAIL_TAKEN",
    );
});
