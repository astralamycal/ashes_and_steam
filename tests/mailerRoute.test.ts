import assert from "node:assert/strict";
import session from "express-session";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.ts";

let server: Server;
let baseUrl: string;
const previousNodeEnv = process.env.NODE_ENV;
process.env.NODE_ENV = "test";
const mailCalls: string[] = [];
const twoFactorCalls: string[] = [];

const app = createApp({
    sessionStore: new session.MemoryStore(),
    sessionSecret: "mailer-route-test-secret",
    secureCookie: false,
    apiServices: {
        mailer: {
            testConnection: async () => {
                mailCalls.push("verify");
            },
            sendMail: async () => {},
        },
        twoFactor: {
            sendTwoFactorCode: async (email: string) => {
                twoFactorCalls.push(email);
            },
            verifyTwoFactorCode: async () => false,
        },
    },
});

before(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
        throw new Error("The test server did not start on a TCP port");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
    });
    if (previousNodeEnv === undefined) {
        delete process.env.NODE_ENV;
    } else {
        process.env.NODE_ENV = previousNodeEnv;
    }
});

test("development mail test route delegates code issuance to TwoFactorService", async () => {
    const response = await fetch(`${baseUrl}/api/test/mailer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: "inbox@example.test" }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        data: { message: "2FA code sent" },
    });
    assert.deepEqual(mailCalls, ["verify"]);
    assert.deepEqual(twoFactorCalls, ["inbox@example.test"]);
});

test("mail test route rejects an invalid recipient before contacting SMTP", async () => {
    const response = await fetch(`${baseUrl}/api/test/mailer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: "not-an-email" }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(mailCalls, ["verify"]);
    assert.deepEqual(twoFactorCalls, ["inbox@example.test"]);
});
