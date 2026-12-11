import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import { MeService } from "../src/services/account/MeService.ts";
import { hashPassword, verifyPassword } from "../src/utils/password.ts";

test("MeService updates profile only with valid 2FA and current password", async () => {
    const hashed = await hashPassword("old-password");
    let savedPassword = hashed;
    let savedUsername = "robin";

    const db = {
        user: {
            findUnique: async () => ({
                id: 1,
                username: savedUsername,
                email: "robin@example.test",
                password: savedPassword,
                role: "User",
                wallet: new Prisma.Decimal("10.00"),
                two_factor_auth: [{ enabled: true }],
            }),
            update: async ({
                data,
            }: {
                data: { username?: string; email?: string; password?: string };
            }) => {
                if (data.username) savedUsername = data.username;
                if (data.password) savedPassword = data.password;
                return {
                    id: 1,
                    username: savedUsername,
                    email: data.email ?? "robin@example.test",
                    role: "User",
                    wallet: new Prisma.Decimal("10.00"),
                    two_factor_auth: [{ enabled: true }],
                };
            },
        },
    };

    const twoFactor = {
        sendTwoFactorCode: async () => undefined,
        verifyTwoFactorCode: async (_email: string, code: string) => code === "123456",
    };

    const service = new MeService(db as never, twoFactor);

    await assert.rejects(
        service.updateProfile(1, {
            username: "robin2",
            currentPassword: "wrong-password",
            newPassword: "new-strong-password",
            code: "123456",
        }),
        (error: unknown) =>
            error instanceof ApiServiceError &&
            error.status === 401 &&
            error.code === "INVALID_CREDENTIALS",
    );

    await assert.rejects(
        service.updateProfile(1, { username: "robin2", code: "000000" }),
        (error: unknown) =>
            error instanceof ApiServiceError &&
            error.status === 401 &&
            error.code === "INVALID_TWO_FACTOR_CODE",
    );

    const updated = await service.updateProfile(1, {
        username: "robin2",
        currentPassword: "old-password",
        newPassword: "new-strong-password",
        code: "123456",
    });

    assert.equal(updated.username, "robin2");
    assert.equal(await verifyPassword("new-strong-password", savedPassword), true);
});

test("MeService keeps 2FA enabled after newer unverified codes are requested", async () => {
    let twoFactorQuery: unknown;
    const db = {
        user: {
            findUnique: async (args: {
                select: { two_factor_auth: { where?: { enabled?: boolean } } };
            }) => {
                twoFactorQuery = args.select.two_factor_auth;
                return {
                    id: 1,
                    username: "robin",
                    email: "robin@example.test",
                    role: "User",
                    wallet: new Prisma.Decimal("10.00"),
                    two_factor_auth: [{ enabled: true }],
                };
            },
        },
    };

    const service = new MeService(db as never, {
        sendTwoFactorCode: async () => undefined,
        verifyTwoFactorCode: async () => true,
    });

    const profile = await service.getProfile(1);

    assert.equal(profile.twoFactorEnabled, true);
    assert.deepEqual(twoFactorQuery, {
        where: { enabled: true },
        select: { enabled: true },
        take: 1,
    });
});

test("MeService blocks deleting the last Admin and deletes regular user dependencies", async () => {
    const deletedModels: string[] = [];
    let role: "Admin" | "User" = "Admin";

    const tx = {
        user: {
            findUnique: async () => ({ id: 1, role }),
            count: async () => 1,
            delete: async () => {
                deletedModels.push("user");
                return {};
            },
        },
        productTransaction: {
            deleteMany: async () => {
                deletedModels.push("productTransaction");
                return { count: 0 };
            },
        },
        transaction: {
            deleteMany: async () => {
                deletedModels.push("transaction");
                return { count: 0 };
            },
        },
        vote: {
            deleteMany: async () => {
                deletedModels.push("vote");
                return { count: 0 };
            },
        },
        decree: {
            deleteMany: async () => {
                deletedModels.push("decree");
                return { count: 0 };
            },
        },
        entry: {
            deleteMany: async () => {
                deletedModels.push("entry");
                return { count: 0 };
            },
        },
        message: {
            deleteMany: async () => {
                deletedModels.push("message");
                return { count: 0 };
            },
        },
    };

    const db = {
        user: {
            findUnique: async () => ({ id: 1, email: "user@example.test", role }),
            count: async () => 1,
        },
        $transaction: async <T>(cb: (client: typeof tx) => Promise<T>) => cb(tx),
    };

    const service = new MeService(db as never, {
        sendTwoFactorCode: async () => undefined,
        verifyTwoFactorCode: async () => true,
    });

    await assert.rejects(
        service.deleteAccount(1, "123456"),
        (error: unknown) =>
            error instanceof ApiServiceError &&
            error.status === 409 &&
            error.code === "LAST_ADMIN_REQUIRED",
    );

    role = "User";
    const result = await service.deleteAccount(1, "123456");
    assert.deepEqual(result, { deleted: true });
    assert.deepEqual(deletedModels, [
        "productTransaction",
        "transaction",
        "vote",
        "decree",
        "entry",
        "message",
        "user",
    ]);
});
