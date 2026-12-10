import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import session from "express-session";
import { Prisma } from "../generated/prisma/client.ts";
import { createApp } from "../src/app.ts";
import {
    contactRateLimit,
    loginRateLimit,
    registerRateLimit,
    resendRateLimit,
    verifyRateLimit,
} from "../src/middlewares/rateLimit.ts";
import { type LoginInput } from "../src/services/auth/LoginService.ts";
import { ApiError } from "../src/middlewares/errors.ts";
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
const testProduct = {
    id: 1,
    name: "Water",
    description: "Bottled water",
    category_id: 1,
    unit_price: new Prisma.Decimal("2.50"),
    stock: 10,
    image_url: "https://example.test/water.png",
    like: 0,
    vue: 0,
    category: { id: 1, name: "Supplies" },
};
let registeredInput: UserInput | undefined;
let registeredAccount: typeof account | undefined;
let nextRegisteredId = 4;
let createdMessageSenderId: number | undefined;
let requestedCopperList: { days?: number; limit: number; offset: number } | undefined;
let stripeWebhookReceivedRawBody = false;
const sentTwoFactorEmails: string[] = [];
let twoFactorAcceptCode = true;
let twoFactorFailedAttempts = 0;
const authLogEntries: {
    type: "INFO" | "WARNING";
    message: string;
    userId: number;
}[] = [];
const registeredAccounts = new Map<number, typeof account>();
const airState = {
    level: 38,
    threshold: 80,
    alert: false,
    manualAlert: false,
    updatedAt: new Date("2026-01-01T00:00:00Z"),
};
const app = createApp({
    sessionStore: new session.MemoryStore(),
    sessionSecret: "test-session-secret",
    secureCookie: false,
    apiServices: {
        register: {
            saveUserToDb: async (input: UserInput) => {
                registeredInput = input;
                registeredAccount = {
                    ...account,
                    id: nextRegisteredId++,
                    username: input.username,
                    email: input.email,
                };
                registeredAccounts.set(registeredAccount.id, registeredAccount);
                return registeredAccount;
            },
        },
        login: {
            validateUser: async (input: LoginInput) => {
                if (
                    input.email === "editor@example.test" &&
                    input.password === "correct-password"
                ) {
                    return {
                        ...account,
                        id: 2,
                        username: "editor",
                        email: input.email,
                        role: "Editor",
                    };
                }
                if (input.email === "admin@example.test" && input.password === "correct-password") {
                    return {
                        ...account,
                        id: 3,
                        username: "admin",
                        email: input.email,
                        role: "Admin",
                    };
                }
                if (input.email !== account.email || input.password !== "correct-password") {
                    throw new ApiError(
                        401,
                        "INVALID_CREDENTIALS",
                        "Email or password is incorrect",
                    );
                }
                return account;
            },
            findUserById: async (id: number) => {
                const registered = registeredAccounts.get(id);
                if (registered) return registered;
                if (id === 1) return account;
                if (id === 2) {
                    return {
                        ...account,
                        id: 2,
                        username: "editor",
                        email: "editor@example.test",
                        role: "Editor",
                    };
                }
                if (id === 3) {
                    return {
                        ...account,
                        id: 3,
                        username: "admin",
                        email: "admin@example.test",
                        role: "Admin",
                    };
                }
                return null;
            },
            recordSuccessfulLogin: async (userId: number) => {
                authLogEntries.push({ type: "INFO", message: "Successful login", userId });
            },
            recordRejectedTwoFactorCode: async (userId: number) => {
                authLogEntries.push({ type: "WARNING", message: "Code 2FA refusé", userId });
            },
        },
        twoFactor: {
            sendTwoFactorCode: async (email: string) => {
                sentTwoFactorEmails.push(email);
                twoFactorFailedAttempts = 0;
            },
            verifyTwoFactorCode: async (_email: string, value: string) => {
                if (!twoFactorAcceptCode || value !== "123456") {
                    twoFactorFailedAttempts += 1;
                    return false;
                }
                return true;
            },
            isVerificationLocked: () => twoFactorFailedAttempts >= 5,
        },
        cart: {
            getCart: async () => emptyCart,
            addItem: async () => emptyCart,
            updateItem: async () => emptyCart,
            removeItem: async () => emptyCart,
        },
        products: {
            listProducts: async () => [testProduct],
            listLikedProducts: async () => [testProduct],
            getProduct: async () => ({ ...testProduct, vue: testProduct.vue + 1 }),
            getProductPriceHistory: async () => [
                {
                    id: 1,
                    price: "2.50",
                    createdAt: new Date("2026-01-01T00:00:00.000Z"),
                },
            ],
            createProduct: async () => testProduct,
            updateProduct: async () => testProduct,
            deleteProduct: async () => testProduct,
        },
        messages: {
            getMessages: async () => ({ messages: [], total: 0 }),
            createMessage: async (senderId, input) => {
                createdMessageSenderId = senderId;
                return {
                    id: 1,
                    content: input.content,
                    sender_id: senderId,
                    receiver_id: input.receiverId ?? null,
                    created_at: new Date("2026-01-01T00:00:00Z"),
                    sender: { id: senderId, username: "editor" },
                    receiver: null,
                };
            },
        },
        logs: {
            getLogs: async () => ({
                logs: [
                    {
                        id: 1,
                        type: "INFO",
                        category: "SURVIVOR",
                        message: "System started",
                        userId: null,
                        createdAt: new Date("2026-01-01T00:00:00Z"),
                    },
                ],
                total: 1,
            }),
        },
        copperValues: {
            listValues: async (options) => {
                requestedCopperList = {
                    days: options?.days,
                    limit: options?.limit ?? 50,
                    offset: options?.offset ?? 0,
                };
                return {
                    values: [],
                    total: 3,
                    limit: requestedCopperList.limit,
                    offset: requestedCopperList.offset,
                };
            },
            latestValue: async () => ({
                id: 1,
                value: "18.50",
                trend: "0.00",
                date: new Date("2026-01-01T00:00:00Z"),
            }),
            createValue: async (input) => ({
                id: 2,
                value: input.value,
                trend: (Number(input.value) - 18.5).toFixed(2),
                date: new Date("2026-01-02T00:00:00Z"),
            }),
        },
        contact: {
            sendContactMessage: async () => ({ message: "Contact message sent" }),
        },
        air: {
            getStatus: () => airState,
            setManualAlert: async (input) => {
                if (input.level !== undefined) airState.level = input.level;
                if (input.active !== undefined) airState.manualAlert = input.active;
                airState.alert = airState.manualAlert || airState.level > airState.threshold;
                return airState;
            },
        },
        me: {
            getProfile: async (id) => ({
                id,
                username: "robin",
                email: "robin@example.test",
                role: "User",
                wallet: "10.00",
                twoFactorEnabled: true,
            }),
            requestTwoFactorCode: async () => ({ maskedEmail: "r···@example.test" }),
            updateProfile: async (id, input) => ({
                id,
                username: input.username ?? "robin",
                email: input.email ?? "robin@example.test",
                role: "User",
                wallet: "10.00",
                twoFactorEnabled: true,
            }),
            exportData: async (id) => ({
                exportedAt: "2026-01-01T00:00:00.000Z",
                profile: {
                    id,
                    username: "robin",
                    email: "robin@example.test",
                    role: "User",
                    wallet: "10.00",
                    twoFactorEnabled: true,
                },
                entries: [],
                transactions: [],
                votes: [],
                likedProducts: [],
                messages: { sent: [], received: [] },
                logs: [],
            }),
            deleteAccount: async () => ({ deleted: true }),
        },
        stripe: {
            createCheckoutSession: async () => ({
                transactionId: 10,
                sessionId: "cs_test_123",
                url: "https://checkout.stripe.com/c/pay/cs_test_123",
            }),
            handleWebhook: async (rawBody) => {
                stripeWebhookReceivedRawBody = Buffer.isBuffer(rawBody);
                return { received: true };
            },
        },
        adminUsers: {
            listUsers: async () => ({
                users: [
                    {
                        id: 3,
                        username: "admin",
                        email: "admin@example.test",
                        role: "Admin",
                        wallet: new Prisma.Decimal(10),
                    },
                ],
                total: 1,
            }),
            getUser: async () => ({
                id: 3,
                username: "admin",
                email: "admin@example.test",
                role: "Admin",
                wallet: new Prisma.Decimal(10),
            }),
            createUser: async (input) => ({
                id: 4,
                username: input.username,
                email: input.email,
                role: input.role ?? "User",
                wallet: new Prisma.Decimal(input.wallet ?? 10),
            }),
            updateUser: async (_actorId, id, input) => ({
                id,
                username: input.username ?? "updated",
                email: input.email ?? "updated@example.test",
                role: input.role ?? "User",
                wallet: new Prisma.Decimal(input.wallet ?? 10),
            }),
            deleteUser: async (_actorId, id) => ({
                id,
                username: "deleted",
                email: "deleted@example.test",
                role: "User",
                wallet: new Prisma.Decimal(10),
            }),
        },
    },
});

beforeEach(() => {
    airState.level = 38;
    airState.alert = false;
    airState.manualAlert = false;
    airState.updatedAt = new Date("2026-01-01T00:00:00Z");

    const rateLimiters = [
        contactRateLimit,
        loginRateLimit,
        registerRateLimit,
        resendRateLimit,
        verifyRateLimit,
    ];
    for (const limiter of rateLimiters) {
        limiter.resetKey("127.0.0.1");
        limiter.resetKey("::/56");
    }
    twoFactorFailedAttempts = 0;
});

function sessionCookie(response: Response): string {
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie, "expected the response to set a session cookie");
    return cookie.split(";")[0];
}

async function loginWithTwoFactor(email: string, password = "correct-password"): Promise<string> {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
    assert.equal(login.status, 200);
    const pendingCookie = sessionCookie(login);

    const verify = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: pendingCookie },
        body: JSON.stringify({ code: "123456" }),
    });
    assert.equal(verify.status, 200);
    return sessionCookie(verify);
}

async function registerWithTwoFactor(input: UserInput): Promise<string> {
    const registration = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
    });
    assert.equal(registration.status, 201);
    const pendingCookie = sessionCookie(registration);

    const verify = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: pendingCookie },
        body: JSON.stringify({ code: "123456" }),
    });
    assert.equal(verify.status, 200);
    return sessionCookie(verify);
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

test("a guest is rejected by the current-user API route with JSON", async () => {
    const response = await fetch(`${baseUrl}/api/auth/me`);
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

test("user data routes require an authenticated session", async () => {
    const requests = [
        fetch(`${baseUrl}/api/entries`),
        fetch(`${baseUrl}/api/entries`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ notes: "Shift", date: "2026-01-01", shift: "DAY" }),
        }),
        fetch(`${baseUrl}/api/entries/1`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ notes: "Updated" }),
        }),
        fetch(`${baseUrl}/api/entries/1`, { method: "DELETE" }),
        fetch(`${baseUrl}/api/decrees/1/votes`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ vote: true }),
        }),
        fetch(`${baseUrl}/api/transactions`),
        fetch(`${baseUrl}/api/transactions/1`),
        fetch(`${baseUrl}/api/transactions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({}),
        }),
        fetch(`${baseUrl}/api/promo-codes/validate`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: "WELCOME" }),
        }),
        fetch(`${baseUrl}/api/products/1/likes`, { method: "POST" }),
        fetch(`${baseUrl}/api/products/1/likes`, { method: "DELETE" }),
    ];

    for (const response of await Promise.all(requests)) {
        assert.equal(response.status, 401);
        assert.equal((await response.json()).error.code, "UNAUTHENTICATED");
    }
});

test("liked products require authentication and product price history is public", async () => {
    const guestLikedProducts = await fetch(`${baseUrl}/api/products/liked`);
    assert.equal(guestLikedProducts.status, 401);

    const productsResponse = await fetch(`${baseUrl}/api/products`);
    assert.equal(productsResponse.status, 200);
    const product = (await productsResponse.json()).data[0];
    assert.deepEqual(product, {
        id: 1,
        name: "Water",
        description: "Bottled water",
        categoryId: 1,
        category: { id: 1, name: "Supplies" },
        unitPrice: "2.50",
        stock: 10,
        imageUrl: "https://example.test/water.png",
        likeCount: 0,
        viewCount: 0,
    });

    const priceHistoryResponse = await fetch(`${baseUrl}/api/products/1/prices`);
    assert.equal(priceHistoryResponse.status, 200);
    assert.deepEqual((await priceHistoryResponse.json()).data, [
        {
            id: 1,
            price: "2.50",
            createdAt: "2026-01-01T00:00:00.000Z",
        },
    ]);

    const cookie = await loginWithTwoFactor(account.email);
    const likedProductsResponse = await fetch(`${baseUrl}/api/products/liked`, {
        headers: { cookie },
    });
    assert.equal(likedProductsResponse.status, 200);
    assert.deepEqual(
        (await likedProductsResponse.json()).data.map((product: { id: number }) => product.id),
        [testProduct.id],
    );
});

test("logs are readable by guests while message routes require Editor or Admin", async () => {
    const logs = await fetch(`${baseUrl}/api/logs`);
    const guestMessages = await fetch(`${baseUrl}/api/messages`);
    const guestCreate = await fetch(`${baseUrl}/api/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content: "Guest message" }),
    });

    assert.equal(logs.status, 200);
    const logsPayload = await logs.json();
    assert.deepEqual(logsPayload.data.logs[0], {
        id: 1,
        type: "INFO",
        category: "SURVIVOR",
        message: "System started",
        userId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
    });
    assert.equal(logsPayload.data.total, 1);
    assert.equal(guestMessages.status, 401);
    assert.equal(guestCreate.status, 401);

    const userCookie = await registerWithTwoFactor({
        username: "regular-user",
        email: "regular-user@example.test",
        password: "long-enough-password",
    });
    const userMessages = await fetch(`${baseUrl}/api/messages`, {
        headers: { cookie: userCookie },
    });
    assert.equal(userMessages.status, 403);
});

test("editors can read and create messages with their session identity", async () => {
    const cookie = await loginWithTwoFactor("editor@example.test");
    const messages = await fetch(`${baseUrl}/api/messages`, { headers: { cookie } });
    assert.equal(messages.status, 200);

    const created = await fetch(`${baseUrl}/api/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ content: "Editor announcement" }),
    });
    assert.equal(created.status, 201);
    assert.equal((await created.json()).data.createdAt, "2026-01-01T00:00:00.000Z");
    assert.equal(createdMessageSenderId, 2);

    const spoofedSender = await fetch(`${baseUrl}/api/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ content: "Spoofed", senderId: 99 }),
    });
    assert.equal(spoofedSender.status, 400);
});

test("editors can update product price but cannot create decrees", async () => {
    const cookie = await loginWithTwoFactor("editor@example.test");
    const priceUpdate = await fetch(`${baseUrl}/api/products/1`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ unitPrice: "12.50" }),
    });
    const decreeCreation = await fetch(`${baseUrl}/api/decrees`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
            title: "Editor decree",
            description: "An editor must not create this poll",
            expiration: new Date(Date.now() + 60_000).toISOString(),
        }),
    });

    assert.equal(priceUpdate.status, 200);
    assert.equal(decreeCreation.status, 403);

    const numericPriceUpdate = await fetch(`${baseUrl}/api/products/1`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ unitPrice: 12.5 }),
    });
    assert.equal(numericPriceUpdate.status, 400);

    const snakeCasePriceUpdate = await fetch(`${baseUrl}/api/products/1`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ unit_price: "12.50" }),
    });
    assert.equal(snakeCasePriceUpdate.status, 400);
});

test("admin management routes reject regular users and keep passwords private", async () => {
    const userCookie = await registerWithTwoFactor({
        username: "admin-route-user",
        email: "admin-route-user@example.test",
        password: "long-enough-password",
    });
    const forbiddenRequests = [
        fetch(`${baseUrl}/api/products`, {
            method: "POST",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({}),
        }),
        fetch(`${baseUrl}/api/products/1`, {
            method: "PATCH",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({ unitPrice: "12.50" }),
        }),
        fetch(`${baseUrl}/api/admin/categories`, {
            method: "POST",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({}),
        }),
        fetch(`${baseUrl}/api/admin/events`, {
            method: "POST",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({}),
        }),
        fetch(`${baseUrl}/api/admin/promo-codes`, { headers: { cookie: userCookie } }),
        fetch(`${baseUrl}/api/admin/users`, { headers: { cookie: userCookie } }),
        fetch(`${baseUrl}/api/admin/transactions`, { headers: { cookie: userCookie } }),
        fetch(`${baseUrl}/api/admin/transactions/1`, { headers: { cookie: userCookie } }),
        fetch(`${baseUrl}/api/decrees`, {
            method: "POST",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({}),
        }),
        fetch(`${baseUrl}/api/decrees/1`, {
            method: "PATCH",
            headers: { "content-type": "application/json", cookie: userCookie },
            body: JSON.stringify({ open: true }),
        }),
    ];
    for (const response of await Promise.all(forbiddenRequests)) {
        assert.equal(response.status, 403);
    }

    const adminCookie = await loginWithTwoFactor("admin@example.test");
    const users = await fetch(`${baseUrl}/api/admin/users?limit=10&offset=0`, {
        headers: { cookie: adminCookie },
    });
    assert.equal(users.status, 200);
    const usersBody = await users.json();
    assert.equal(usersBody.data.total, 1);
    assert.deepEqual(usersBody.data.users[0], {
        id: 3,
        username: "admin",
        email: "admin@example.test",
        role: "Admin",
        wallet: "10.00",
    });
    assert.equal(JSON.stringify(usersBody).includes("password"), false);
    assert.equal(JSON.stringify(usersBody).includes("code_hash"), false);

    const created = await fetch(`${baseUrl}/api/admin/users`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: adminCookie },
        body: JSON.stringify({
            username: "new-admin-user",
            email: "new-admin-user@example.test",
            password: "long-enough-password",
        }),
    });
    const createdBody = await created.json();
    assert.equal(created.status, 201);
    assert.equal(createdBody.data.username, "new-admin-user");
    assert.equal("password" in createdBody.data, false);
    assert.equal("code_hash" in createdBody.data, false);
});

test("authenticated cart routes return a cart and reject client-supplied prices", async () => {
    const cookie = await registerWithTwoFactor({
        username: "cart-user",
        email: "cart-user@example.test",
        password: "long-enough-password",
    });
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

    const invalidProductId = await fetch(`${baseUrl}/api/cart/items/not-a-number`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ quantity: 2 }),
    });
    assert.equal(invalidProductId.status, 400);
    assert.equal((await invalidProductId.json()).error.code, "VALIDATION_ERROR");

    const addWithClientPrice = await fetch(`${baseUrl}/api/cart/items`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ productId: 1, quantity: 1, unitPrice: 0.01 }),
    });

    assert.equal(addWithClientPrice.status, 400);
    assert.equal((await addWithClientPrice.json()).error.code, "VALIDATION_ERROR");
});

test("registration creates a pending 2FA session and requires verification before login", async () => {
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
    assert.deepEqual(body.data, {
        requiresTwoFactor: true,
        maskedEmail: "n···@example.test",
    });
    assert.equal(JSON.stringify(body).includes("long-enough-password"), false);
    assert.equal(sentTwoFactorEmails.includes("new-user@example.test"), true);

    const pendingCookie = sessionCookie(response);
    const beforeVerify = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: pendingCookie },
    });
    assert.equal(beforeVerify.status, 401);

    const verify = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: pendingCookie },
        body: JSON.stringify({ code: "123456" }),
    });
    assert.equal(verify.status, 200);
    assert.deepEqual((await verify.json()).data.user, {
        id: registeredAccount?.id,
        username: "new-user",
        email: "new-user@example.test",
        role: "User",
    });
});

test("registration accepts promoCodeId and rejects promo_code_id", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "promo-user",
            email: "promo-user@example.test",
            password: "long-enough-password",
            promoCodeId: 7,
        }),
    });

    assert.equal(response.status, 201);
    assert.equal(registeredInput?.promoCodeId, 7);

    const invalidResponse = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: "promo-user-alias",
            email: "promo-user-alias@example.test",
            password: "long-enough-password",
            promo_code_id: 7,
        }),
    });

    assert.equal(invalidResponse.status, 400);
});

test("login uses two-step 2FA verification before starting a session and logout invalidates it", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            email: account.email,
            password: "correct-password",
        }),
    });
    assert.equal(login.status, 200);
    assert.deepEqual(await login.json(), {
        data: {
            requiresTwoFactor: true,
            maskedEmail: "r···@example.test",
        },
    });
    const pendingCookie = sessionCookie(login);

    const beforeVerify = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: pendingCookie },
    });
    assert.equal(beforeVerify.status, 401);

    const badVerify = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: pendingCookie },
        body: JSON.stringify({ code: "000000" }),
    });
    assert.equal(badVerify.status, 401);

    const resend = await fetch(`${baseUrl}/api/auth/resend`, {
        method: "POST",
        headers: { cookie: pendingCookie },
    });
    assert.equal(resend.status, 200);

    const verify = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: pendingCookie },
        body: JSON.stringify({ code: "123456" }),
    });
    assert.equal(verify.status, 200);
    assert.deepEqual((await verify.json()).data.user, account);

    const cookie = sessionCookie(verify);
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

test("pending 2FA sessions are rejected by authenticated and role-based routes", async () => {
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

    const [authenticatedRoute, roleRoute] = await Promise.all([
        fetch(`${baseUrl}/api/cart`, { headers: { cookie } }),
        fetch(`${baseUrl}/api/messages`, { headers: { cookie } }),
    ]);

    assert.equal(authenticatedRoute.status, 401);
    assert.equal(roleRoute.status, 401);
});

test("2FA verification requires a pending session", async () => {
    const response = await fetch(`${baseUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: "123456" }),
    });

    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, "TWO_FACTOR_REQUIRED");
});

test("2FA verification clears the pending session after five failed attempts", async () => {
    twoFactorAcceptCode = false;
    authLogEntries.length = 0;
    try {
        const pending = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                email: account.email,
                password: "correct-password",
            }),
        });
        const cookie = sessionCookie(pending);

        for (let attempt = 0; attempt < 5; attempt += 1) {
            const response = await fetch(`${baseUrl}/api/auth/verify`, {
                method: "POST",
                headers: { "content-type": "application/json", cookie },
                body: JSON.stringify({ code: "654321" }),
            });
            assert.equal(response.status, 401);
        }

        const retry = await fetch(`${baseUrl}/api/auth/verify`, {
            method: "POST",
            headers: { "content-type": "application/json", cookie },
            body: JSON.stringify({ code: "123456" }),
        });
        assert.equal(retry.status, 401);
        assert.equal((await retry.json()).error.code, "TWO_FACTOR_REQUIRED");
        assert.deepEqual(
            authLogEntries,
            Array.from({ length: 5 }, () => ({
                type: "WARNING",
                message: "Code 2FA refusé",
                userId: account.id,
            })),
        );
        const serializedLogs = JSON.stringify(authLogEntries);
        assert.equal(serializedLogs.includes(account.email), false);
        assert.equal(serializedLogs.includes("654321"), false);
    } finally {
        twoFactorAcceptCode = true;
    }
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

test("login rate limit returns a JSON 429 after ten requests from one IP", async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const response = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({}),
        });
        assert.equal(response.status, 400);
    }

    const limited = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
    });
    assert.equal(limited.status, 429);
    assert.equal((await limited.json()).error.code, "RATE_LIMITED");
});

test("invalid request data returns a field-specific JSON validation error", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            username: " ",
            email: "validation@example.test",
            password: "long-enough-password",
        }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.equal(
        body.error.details.some((detail: { field: string }) => detail.field === "username"),
        true,
    );
});

test("unknown and removed test API routes return a JSON 404", async () => {
    const responses = await Promise.all([
        fetch(`${baseUrl}/api/not-a-route`),
        fetch(`${baseUrl}/api/test/protected`),
        fetch(`${baseUrl}/api/test/validation`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ username: "test" }),
        }),
        fetch(`${baseUrl}/api/test/anything`),
    ]);

    for (const response of responses) {
        assert.equal(response.status, 404);
        assert.equal((await response.json()).error.code, "NOT_FOUND");
    }
});

test("malformed JSON returns a JSON 400", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "BAD_REQUEST");
});

test("copper values can be created by Editors and Admins", async () => {
    const userCookie = await loginWithTwoFactor(account.email);
    const editorCookie = await loginWithTwoFactor("editor@example.test");
    const adminCookie = await loginWithTwoFactor("admin@example.test");

    assert.equal(
        (
            await fetch(`${baseUrl}/api/copper-values`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ value: "20.00" }),
            })
        ).status,
        401,
    );
    assert.equal(
        (
            await fetch(`${baseUrl}/api/copper-values`, {
                method: "POST",
                headers: { "content-type": "application/json", cookie: userCookie },
                body: JSON.stringify({ value: "20.00" }),
            })
        ).status,
        403,
    );

    const editorRes = await fetch(`${baseUrl}/api/copper-values`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: editorCookie },
        body: JSON.stringify({ value: "20.50" }),
    });
    assert.equal(editorRes.status, 201);

    const numericCopperRes = await fetch(`${baseUrl}/api/copper-values`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: adminCookie },
        body: JSON.stringify({ value: 19 }),
    });
    assert.equal(numericCopperRes.status, 400);

    const adminRes = await fetch(`${baseUrl}/api/copper-values`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: adminCookie },
        body: JSON.stringify({ value: "19.00" }),
    });
    assert.equal(adminRes.status, 201);
    assert.deepEqual((await adminRes.json()).data, {
        id: 2,
        value: "19.00",
        trend: "0.50",
        date: "2026-01-02T00:00:00.000Z",
    });
});

test("copper value history supports days and pagination", async () => {
    const response = await fetch(`${baseUrl}/api/copper-values?days=30&limit=10&offset=20`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        data: [],
        pagination: { total: 3, limit: 10, offset: 20 },
    });
    assert.deepEqual(requestedCopperList, { days: 30, limit: 10, offset: 20 });
});

test("air monitor is public and manual alert is restricted to Admins", async () => {
    const userCookie = await loginWithTwoFactor(account.email);
    const editorCookie = await loginWithTwoFactor("editor@example.test");
    const adminCookie = await loginWithTwoFactor("admin@example.test");

    const publicAir = await fetch(`${baseUrl}/api/air`);
    assert.equal(publicAir.status, 200);
    assert.equal((await publicAir.json()).data.alert, false);

    assert.equal(
        (
            await fetch(`${baseUrl}/api/air/alert`, {
                method: "POST",
                headers: { "content-type": "application/json", cookie: userCookie },
                body: JSON.stringify({ active: true }),
            })
        ).status,
        403,
    );
    assert.equal(
        (
            await fetch(`${baseUrl}/api/air/alert`, {
                method: "POST",
                headers: { "content-type": "application/json", cookie: editorCookie },
                body: JSON.stringify({ active: true }),
            })
        ).status,
        403,
    );

    const adminAlert = await fetch(`${baseUrl}/api/air/alert`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: adminCookie },
        body: JSON.stringify({ active: true, level: 88 }),
    });
    assert.equal(adminAlert.status, 200);
    assert.equal((await adminAlert.json()).data.alert, true);
});

test("contact route validates input and delegates to contact service", async () => {
    const bad = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Robin", email: "bad", message: "short" }),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            name: "Robin",
            email: "robin@example.test",
            message: "Ventilation report from sector 4.",
        }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual((await ok.json()).data, { message: "Contact message sent" });
});

test("me RGPD routes require authentication and destroy session on deletion", async () => {
    assert.equal((await fetch(`${baseUrl}/api/me`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/api/me/export`)).status, 401);

    const cookie = await loginWithTwoFactor(account.email);
    const profileRes = await fetch(`${baseUrl}/api/me`, { headers: { cookie } });
    assert.equal(profileRes.status, 200);
    assert.equal((await profileRes.json()).data.username, "robin");

    const patchRes = await fetch(`${baseUrl}/api/me`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ username: "robin2", code: "123456" }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).data.username, "robin2");

    const exportRes = await fetch(`${baseUrl}/api/me/export?code=123456`, {
        headers: { cookie },
    });
    assert.equal(exportRes.status, 200);
    assert.equal((await exportRes.json()).data.profile.email, "robin@example.test");

    const deleteRes = await fetch(`${baseUrl}/api/me`, {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ code: "123456" }),
    });
    assert.equal(deleteRes.status, 200);
    assert.equal((await fetch(`${baseUrl}/api/me`, { headers: { cookie } })).status, 401);
});

test("stripe checkout and webhook endpoints enforce auth and validate requests", async () => {
    assert.equal(
        (
            await fetch(`${baseUrl}/api/stripe/checkout`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({}),
            })
        ).status,
        401,
    );
    assert.equal(
        (
            await fetch(`${baseUrl}/api/checkout/stripe`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({}),
            })
        ).status,
        401,
    );

    const cookie = await loginWithTwoFactor(account.email);
    const checkout = await fetch(`${baseUrl}/api/stripe/checkout`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({}),
    });
    assert.equal(checkout.status, 201);
    assert.equal((await checkout.json()).data.sessionId, "cs_test_123");

    const stripeAliasCheckout = await fetch(`${baseUrl}/api/checkout/stripe`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({}),
    });
    assert.equal(stripeAliasCheckout.status, 201);
    assert.equal((await stripeAliasCheckout.json()).data.sessionId, "cs_test_123");

    const webhook = await fetch(`${baseUrl}/api/stripe/webhook`, {
        method: "POST",
        headers: { "content-type": "application/json", "stripe-signature": "sig_test" },
        body: JSON.stringify({ type: "checkout.session.completed" }),
    });
    assert.equal(webhook.status, 200);
    assert.deepEqual((await webhook.json()).data, { received: true });
    assert.equal(stripeWebhookReceivedRawBody, true);
});

test("logs and messages reject invalid pagination query parameters", async () => {
    const editorCookie = await loginWithTwoFactor("editor@example.test");
    assert.equal((await fetch(`${baseUrl}/api/logs?limit=0`)).status, 400);
    assert.equal(
        (await fetch(`${baseUrl}/api/messages?offset=-1`, { headers: { cookie: editorCookie } }))
            .status,
        400,
    );
});
