import assert from "node:assert/strict";
import { test } from "node:test";
import { LogCategory, Type } from "../generated/prisma/enums.ts";
import { InvalidCredentialsError, LoginService } from "../src/services/auth/LoginService.ts";
import { ApiError } from "../src/middlewares/errors.ts";
import { hashPassword } from "../src/utils/SecurityConfig.ts";

const email = "person@example.test";
const password = "correct horse battery staple";

async function createLogin(logEntries: unknown[], userExists = true) {
    const user = {
        id: 12,
        username: "person",
        email,
        password: await hashPassword(password),
        role: "User",
    };
    const db = {
        user: {
            findUnique: async () => (userExists ? user : null),
        },
    };
    const accessLogs = {
        logEvent: async (
            type: Type,
            message: string,
            category: LogCategory,
            options: { userId?: number },
        ) => {
            logEntries.push({ type, message, category, ...options });
            return {};
        },
    };

    return new LoginService(db as never, accessLogs as never);
}

test("successful login records an INFO access log", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await login.validateUser({ email, password });

    assert.deepEqual(logEntries, [
        {
            type: Type.INFO,
            message: "Successful login",
            category: LogCategory.SURVIVOR,
            userId: 12,
        },
    ]);
});

test("successful password validation can defer its success log until after 2FA", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await login.validateUser({ email, password }, { recordSuccess: false });
    assert.deepEqual(logEntries, []);

    await login.recordSuccessfulLogin(12);
    assert.deepEqual(logEntries, [
        {
            type: Type.INFO,
            message: "Successful login",
            category: LogCategory.SURVIVOR,
            userId: 12,
        },
    ]);
});

test("a rejected 2FA code creates a generic WARNING without user secrets", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await login.recordRejectedTwoFactorCode(12);

    assert.deepEqual(logEntries, [
        {
            type: Type.WARNING,
            message: "Code 2FA refusé",
            category: LogCategory.SURVIVOR,
            userId: 12,
        },
    ]);
    assert.equal(JSON.stringify(logEntries).includes(email), false);
    assert.equal(JSON.stringify(logEntries).includes("123456"), false);
});

test("failed login records a WARNING access log without credentials", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await assert.rejects(login.validateUser({ email, password: "wrong password" }), {
        constructor: ApiError,
    });

    assert.deepEqual(logEntries, [
        {
            type: Type.WARNING,
            message: "Failed login",
            category: LogCategory.SURVIVOR,
            userId: 12,
        },
    ]);
    assert.equal(JSON.stringify(logEntries).includes(email), false);
    assert.equal(JSON.stringify(logEntries).includes("wrong password"), false);
});

test("unknown account login attempts are recorded without a user ID", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries, false);

    await assert.rejects(login.validateUser({ email, password }), {
        constructor: InvalidCredentialsError,
    });

    assert.deepEqual(logEntries, [
        {
            type: Type.WARNING,
            message: "Failed login",
            category: LogCategory.SURVIVOR,
        },
    ]);
});
