import assert from "node:assert/strict";
import { test } from "node:test";
import { AuthController, TwoFactorDeliveryError } from "../src/controllers/auth/AuthController.ts";

function createResponse() {
    let status = 200;
    let body: unknown;
    const res = {
        status(value: number) {
            status = value;
            return this;
        },
        json(value: unknown) {
            body = value;
            return this;
        },
    };
    return {
        res,
        getStatus: () => status,
        getBody: () => body,
    };
}

function createRequest(body: unknown) {
    return {
        body,
        session: {
            regenerate: (callback: (error?: unknown) => void) => callback(),
            save: (callback: (error?: unknown) => void) => callback(),
        },
    };
}

test("registration rolls back the account when 2FA email delivery fails", async () => {
    let deletedId: number | undefined;
    const controller = new AuthController({
        register: {
            saveUserToDb: async () => ({
                id: 42,
                username: "robin",
                email: "robin@example.test",
                role: "User",
            }),
            deleteUser: async (id) => {
                deletedId = id;
            },
        },
        twoFactor: {
            sendTwoFactorCode: async () => {
                throw new Error("SMTP unavailable");
            },
        },
    });
    const { res } = createResponse();
    const req = createRequest({
        username: "robin",
        email: "robin@example.test",
        password: "correct-horse-battery",
    });
    let receivedError: unknown;

    await controller.register(
        req as never,
        res as never,
        ((error: unknown) => {
            receivedError = error;
        }) as never,
    );

    assert.equal(deletedId, 42);
    assert.ok(receivedError instanceof TwoFactorDeliveryError);
    assert.equal(receivedError.status, 503);
    assert.equal(receivedError.code, "TWO_FACTOR_DELIVERY_FAILED");
    assert.equal(receivedError.message, "Le code de vérification n'a pas pu être envoyé");
});

test("login returns 503 when 2FA email delivery fails", async () => {
    const controller = new AuthController({
        login: {
            validateUser: async () => ({
                id: 7,
                username: "robin",
                email: "robin@example.test",
                role: "User",
            }),
            findUserById: async () => null,
            recordSuccessfulLogin: async () => undefined,
            recordRejectedTwoFactorCode: async () => undefined,
        },
        twoFactor: {
            sendTwoFactorCode: async () => {
                throw new Error("SMTP unavailable");
            },
        },
    });
    const { res } = createResponse();
    const req = createRequest({
        email: "robin@example.test",
        password: "correct-horse-battery",
    });
    let receivedError: unknown;

    await controller.login(
        req as never,
        res as never,
        ((error: unknown) => {
            receivedError = error;
        }) as never,
    );

    assert.ok(receivedError instanceof TwoFactorDeliveryError);
    assert.equal(receivedError.status, 503);
    assert.equal(receivedError.code, "TWO_FACTOR_DELIVERY_FAILED");
});
