import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import session from "express-session";
import { createApp } from "../src/app.ts";
import { InvalidCredentialsError, type LoginInput } from "../src/services/auth/LoginService.ts";
import type { UserInput } from "../src/services/auth/RegisterService.ts";

let server: Server;
let baseUrl: string;
const account = {
    id: 1,
    username: "robin",
    email: "robin@example.test",
    role: "User" as const,
};
const emptyCart = { items: [], total: "0.00" };
let registeredInput: UserInput | undefined;
const app = createApp({
    sessionStore: new session.MemoryStore(),
    sessionSecret: "test-session-secret",
    secureCookie: false,
    apiServices: {
        register: {
            saveUsertoDB: async (input: UserInput) => {
                registeredInput = input;
                return {
                    ...account,
                    username: input.username,
                    email: input.email,
                };
            },
        },
        login: {
            validateUser: async (input: LoginInput) => {
                if (input.email !== account.email || input.password !== "correct-password") {
                    throw new InvalidCredentialsError();
                }
                return account;
            },
        },
        cart: {
            getCart: async () => emptyCart,
            addItem: async () => emptyCart,
            updateItem: async () => emptyCart,
            removeItem: async () => emptyCart,
        },
    },
});

function sessionCookie(response: Response): string {
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie, "expected the response to set a session cookie");
    return cookie.split(";")[0];
}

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
});

test("GET / responds with Hello World!", async () => {
    const response = await fetch(baseUrl);

    assert.equal(response.status, 200);
    assert.equal(await response.text(), "Hello World!");
});

test("a guest is rejected by a protected API route with JSON", async () => {
    const response = await fetch(`${baseUrl}/api/test/protected`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(response.headers.get("content-type")?.includes("application/json"), true);
    assert.deepEqual(body, {
        error: {
            code: "UNAUTHENTICATED",
            message: "Authentication is required",
        },
    });
});

test("all cart routes reject guests with JSON 401 errors", async () => {
    const responses = await Promise.all([
        fetch(`${baseUrl}/api/cart`),
        fetch(`${baseUrl}/api/cart/items`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ productId: 1, quantity: 1 }),
        }),
        fetch(`${baseUrl}/api/cart/items/1`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ quantity: 2 }),
        }),
        fetch(`${baseUrl}/api/cart/items/1`, { method: "DELETE" }),
    ]);

    for (const response of responses) {
        assert.equal(response.status, 401);
        assert.equal((await response.json()).error.code, "UNAUTHENTICATED");
    }
});

test("authenticated cart routes return a cart and reject client-supplied prices", async () => {
    const registration = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "cart-user",
            email: "cart-user@example.test",
            password: "long-enough-password",
        }),
    });
    const cookie = sessionCookie(registration);
    const cart = await fetch(`${baseUrl}/api/cart`, { headers: { cookie } });

    assert.equal(cart.status, 200);
    assert.deepEqual((await cart.json()).data, emptyCart);

    const add = await fetch(`${baseUrl}/api/cart/items`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ productId: 1, quantity: 1 }),
    });
    const update = await fetch(`${baseUrl}/api/cart/items/1`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ quantity: 2 }),
    });
    const remove = await fetch(`${baseUrl}/api/cart/items/1`, {
        method: "DELETE",
        headers: { cookie },
    });

    assert.equal(add.status, 200);
    assert.equal(update.status, 200);
    assert.equal(remove.status, 200);

    const addWithClientPrice = await fetch(`${baseUrl}/api/cart/items`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ productId: 1, quantity: 1, unitPrice: 0.01 }),
    });

    assert.equal(addWithClientPrice.status, 400);
    assert.equal((await addWithClientPrice.json()).error.code, "VALIDATION_ERROR");
});

test("registration creates a session and returns no password", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "new-user",
            email: "NEW-USER@example.test",
            password: "long-enough-password",
        }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.deepEqual(body.data.user, {
        id: account.id,
        username: "new-user",
        email: "new-user@example.test",
        role: "User",
    });

    const currentUser = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: sessionCookie(response) },
    });
    assert.equal(currentUser.status, 200);
    assert.deepEqual((await currentUser.json()).data.user, {
        id: account.id,
        role: "User",
    });
});

test("registration accepts promo_code_id and rejects the camelCase alias", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "promo-user",
            email: "promo-user@example.test",
            password: "long-enough-password",
            promo_code_id: 7,
        }),
    });

    assert.equal(response.status, 201);
    assert.equal(registeredInput?.promo_code_id, 7);

    const invalidResponse = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "promo-user-alias",
            email: "promo-user-alias@example.test",
            password: "long-enough-password",
            promoCodeId: 7,
        }),
    });

    assert.equal(invalidResponse.status, 400);
});

test("login starts a session and logout invalidates it", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            email: account.email,
            password: "correct-password",
        }),
    });
    assert.equal(login.status, 200);

    const cookie = sessionCookie(login);
    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
        method: "POST",
        headers: { cookie },
    });
    assert.equal(logout.status, 200);

    const currentUser = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie },
    });
    assert.equal(currentUser.status, 401);
});

test("invalid login credentials return a JSON 401", async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            email: account.email,
            password: "wrong-password",
        }),
    });

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        error: {
            code: "INVALID_CREDENTIALS",
            message: "Email or password is incorrect",
        },
    });
});

test("invalid request data returns a field-specific JSON validation error", async () => {
    const response = await fetch(`${baseUrl}/api/test/validation`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: " " }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.equal(
        body.error.details.some((detail: { field: string }) => detail.field === "username"),
        true,
    );
});

test("unknown API routes return a JSON 404", async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
});

test("malformed JSON returns a JSON 400", async () => {
    const response = await fetch(`${baseUrl}/api/test/validation`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "BAD_REQUEST");
});
