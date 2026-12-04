import assert from "node:assert/strict";
import { test } from "node:test";
import { Type } from "../generated/prisma/enums.ts";
import { InvalidCredentialsError, Login } from "../src/services/auth/LoginService.ts";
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
        logEvent: async (type: Type, message: string, options: { userId?: number }) => {
            logEntries.push({ type, message, ...options });
            return {};
        },
    };

    return new Login(db as never, accessLogs as never);
}

test("successful login records an INFO access log", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await login.validateUser({ email, password });

    assert.deepEqual(logEntries, [{ type: Type.INFO, message: "Successful login", userId: 12 }]);
});

test("failed login records a WARNING access log without credentials", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries);

    await assert.rejects(login.validateUser({ email, password: "wrong password" }), {
        constructor: InvalidCredentialsError,
    });

    assert.deepEqual(logEntries, [{ type: Type.WARNING, message: "Failed login", userId: 12 }]);
    assert.equal(JSON.stringify(logEntries).includes(email), false);
    assert.equal(JSON.stringify(logEntries).includes("wrong password"), false);
});

test("unknown account login attempts are recorded without a user ID", async () => {
    const logEntries: unknown[] = [];
    const login = await createLogin(logEntries, false);

    await assert.rejects(login.validateUser({ email, password }), {
        constructor: InvalidCredentialsError,
    });

    assert.deepEqual(logEntries, [{ type: Type.WARNING, message: "Failed login" }]);
});
