import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import { Prisma } from "../generated/prisma/client.ts";
import { apiErrorHandler } from "../src/middlewares/errors.ts";
import { createApiRouter } from "../src/routers/API.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import {
    PromoCodeService,
    type PromoCodeServiceContract,
} from "../src/services/checkout/PromoCodeService.ts";

type Role = "Guest" | "User" | "Editor" | "Admin";

interface TestPromoCode {
    id: number;
    code: string;
    discount: Prisma.Decimal;
    expiration: Date;
    active: boolean;
    authorized_users: { id: number }[];
}

interface TestUser {
    promo_code_id: number | null;
    authorized_code: { id: number }[];
}

interface ApiResponseBody {
    data?: unknown;
    error?: { code?: string; message?: string };
}

const userId = 42;
const oneHour = 60 * 60 * 1000;
const regularUser: TestUser = { promo_code_id: null, authorized_code: [] };

const notUsed = async (): Promise<never> => {
    throw new Error("Not used by validatePromoCode");
};

function promoCode(overrides: Partial<TestPromoCode> = {}): TestPromoCode {
    return {
        id: 1,
        code: "SAVE5",
        discount: new Prisma.Decimal("5.00"),
        expiration: new Date(Date.now() + oneHour),
        active: true,
        authorized_users: [],
        ...overrides,
    };
}

function createPromoDatabase(promoCodes: TestPromoCode[], user: TestUser | null = regularUser) {
    return {
        promoCode: {
            findMany: notUsed,
            create: notUsed,
            update: notUsed,
            findUnique: async ({ where }: { where: { code: string } }) =>
                promoCodes.find((item) => item.code === where.code) ?? null,
        },
        user: {
            findUnique: async () => user,
        },
    };
}

function createPromoRouteSpy(failWith?: ApiServiceError) {
    const calls: string[] = [];
    const sampleRecord = {
        id: 1,
        code: "SAVE5",
        discount: new Prisma.Decimal("5.00"),
        expiration: new Date(Date.now() + oneHour),
        active: true,
    };

    const service: PromoCodeServiceContract = {
        listPromoCodes: async () => {
            calls.push("listPromoCodes");
            if (failWith) throw failWith;
            return [sampleRecord];
        },
        createPromoCode: async () => {
            calls.push("createPromoCode");
            if (failWith) throw failWith;
            return sampleRecord;
        },
        updatePromoCode: async () => {
            calls.push("updatePromoCode");
            if (failWith) throw failWith;
            return sampleRecord;
        },
        validatePromoCode: async (code) => {
            calls.push(`validatePromoCode:${code}`);
            if (failWith) throw failWith;
            return {
                id: 1,
                code,
                discount: "5.00",
                expiration: sampleRecord.expiration,
            };
        },
    };

    return { service, calls };
}

async function callPromoRoute(
    service: PromoCodeServiceContract,
    role: Role,
    method: string,
    path: string,
    body?: unknown,
) {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        Object.assign(req, {
            session: role === "Guest" ? {} : { user: { id: userId, role } },
        });
        next();
    });
    app.use("/api", createApiRouter({ promoCodes: service }));
    app.use(apiErrorHandler);

    const server = app.listen(0);
    await once(server, "listening");
    try {
        const { port } = server.address() as AddressInfo;
        const response = await fetch(`http://127.0.0.1:${port}${path}`, {
            method,
            headers: { "content-type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const payload = (await response.json().catch(() => ({}))) as ApiResponseBody;
        return { status: response.status, body: payload };
    } finally {
        server.closeAllConnections();
        server.close();
    }
}

test("a valid promo code is returned with its discount as a two-decimal string", async () => {
    const validCode = promoCode();

    const result = await new PromoCodeService(createPromoDatabase([validCode])).validatePromoCode(
        "SAVE5",
        userId,
    );

    assert.deepEqual(result, {
        id: 1,
        code: "SAVE5",
        discount: "5.00",
        expiration: validCode.expiration,
    });
});

test("an unknown, expired or deactivated promo code is refused as invalid", async () => {
    const databases = [
        createPromoDatabase([promoCode({ code: "OTHER" })]),
        createPromoDatabase([promoCode({ expiration: new Date(Date.now() - oneHour) })]),
        createPromoDatabase([promoCode({ active: false })]),
    ];

    for (const database of databases) {
        await assert.rejects(new PromoCodeService(database).validatePromoCode("SAVE5", userId), {
            status: 400,
            code: "INVALID_PROMO_CODE",
        });
    }
});

test("a restricted promo code is refused to a user who is not authorized", async () => {
    const restricted = promoCode({ authorized_users: [{ id: 99 }] });
    const service = new PromoCodeService(createPromoDatabase([restricted]));

    await assert.rejects(service.validatePromoCode("SAVE5", userId), {
        status: 403,
        code: "PROMO_CODE_NOT_AUTHORIZED",
    });
});

test("a restricted promo code is accepted when the user is authorized in any way", async () => {
    const otherUsersOnly = [{ id: 99 }];
    const cases: [TestPromoCode, TestUser][] = [
        [promoCode({ authorized_users: [{ id: userId }] }), regularUser],
        [
            promoCode({ authorized_users: otherUsersOnly }),
            { promo_code_id: null, authorized_code: [{ id: 1 }] },
        ],
        [
            promoCode({ authorized_users: otherUsersOnly }),
            { promo_code_id: 1, authorized_code: [] },
        ],
    ];

    for (const [restricted, user] of cases) {
        const service = new PromoCodeService(createPromoDatabase([restricted], user));

        const result = await service.validatePromoCode("SAVE5", userId);

        assert.equal(result.code, "SAVE5");
    }
});

test("validating a promo code for an unknown user answers USER_NOT_FOUND", async () => {
    const service = new PromoCodeService(createPromoDatabase([promoCode()], null));

    await assert.rejects(service.validatePromoCode("SAVE5", userId), {
        status: 404,
        code: "USER_NOT_FOUND",
    });
});

test("POST /api/promo-codes/validate rejects guests with 401 and accepts authenticated users", async () => {
    const guestSpy = createPromoRouteSpy();
    const guestResponse = await callPromoRoute(
        guestSpy.service,
        "Guest",
        "POST",
        "/api/promo-codes/validate",
        { code: "SAVE5" },
    );
    assert.equal(guestResponse.status, 401);
    assert.equal(guestResponse.body.error?.code, "UNAUTHENTICATED");
    assert.deepEqual(guestSpy.calls, []);

    const userSpy = createPromoRouteSpy();
    const userResponse = await callPromoRoute(
        userSpy.service,
        "User",
        "POST",
        "/api/promo-codes/validate",
        { code: "SAVE5" },
    );
    assert.equal(userResponse.status, 200);
    assert.deepEqual(userSpy.calls, ["validatePromoCode:SAVE5"]);
});

test("POST /api/promo-codes/validate forwards 400 and 403 service errors", async () => {
    const invalidSpy = createPromoRouteSpy(
        new ApiServiceError(400, "INVALID_PROMO_CODE", "Promo code is invalid or expired"),
    );
    const invalidResponse = await callPromoRoute(
        invalidSpy.service,
        "User",
        "POST",
        "/api/promo-codes/validate",
        { code: "EXPIRED" },
    );
    assert.equal(invalidResponse.status, 400);
    assert.equal(invalidResponse.body.error?.code, "INVALID_PROMO_CODE");

    const forbiddenSpy = createPromoRouteSpy(
        new ApiServiceError(
            403,
            "PROMO_CODE_NOT_AUTHORIZED",
            "User is not authorized to use this promo code",
        ),
    );
    const forbiddenResponse = await callPromoRoute(
        forbiddenSpy.service,
        "User",
        "POST",
        "/api/promo-codes/validate",
        { code: "VIP" },
    );
    assert.equal(forbiddenResponse.status, 403);
    assert.equal(forbiddenResponse.body.error?.code, "PROMO_CODE_NOT_AUTHORIZED");
});
