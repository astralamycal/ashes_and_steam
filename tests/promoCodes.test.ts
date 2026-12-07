import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { PromoCodeService } from "../src/services/PromoCodeService.ts";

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
