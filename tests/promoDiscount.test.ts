import assert from "node:assert/strict";
import { test } from "node:test";
import { TransactionService } from "../src/services/checkout/TransactionService.ts";
import { createCheckoutDatabase, type CheckoutPromoCode } from "./helpers/checkoutDatabase.ts";

const userId = 42;
const oneHour = 60 * 60 * 1000;

function promoCode(overrides: Partial<CheckoutPromoCode> = {}): CheckoutPromoCode {
    return {
        id: 3,
        code: "SAVE5",
        discount: "5.00",
        expiration: new Date(Date.now() + oneHour),
        active: true,
        authorized_users: [],
        ...overrides,
    };
}

function createScenario(options: { wallet?: string; promoCodes?: CheckoutPromoCode[] } = {}) {
    return createCheckoutDatabase({
        products: [{ id: 1, name: "Copper cup", unitPrice: "10.00", stock: 5 }],
        cartItems: [{ productId: 1, quantity: 2 }],
        wallet: options.wallet ?? "100.00",
        promoCodes: options.promoCodes ?? [],
    });
}

test("a fixed discount is subtracted from the subtotal and the wallet pays the rest", async () => {
    const database = createScenario({ promoCodes: [promoCode()] });

    const purchase = await new TransactionService(database).checkout(userId, {
        promoCode: "SAVE5",
    });

    assert.equal(purchase.totalPrice, "15.00");
    assert.equal(purchase.discountAmount, "5.00");
    assert.equal(database.walletBalance(), "85.00");
    assert.equal(database.createdTransactions()[0]?.promo_code_id, 3);
});

test("a discount larger than the subtotal is capped at the subtotal", async () => {
    const database = createScenario({ promoCodes: [promoCode({ discount: "50.00" })] });

    const purchase = await new TransactionService(database).checkout(userId, {
        promoCode: "SAVE5",
    });

    assert.equal(purchase.totalPrice, "0.00");
    assert.equal(purchase.discountAmount, "20.00");
    assert.equal(database.walletBalance(), "100.00");
    assert.equal(database.stockOf(1), 3);
    assert.equal(database.cartLineCount(), 0);
});

test("checkout without a promo code applies no discount", async () => {
    const database = createScenario();

    const purchase = await new TransactionService(database).checkout(userId, {});

    assert.equal(purchase.totalPrice, "20.00");
    assert.equal(purchase.discountAmount, "0.00");
    assert.equal(database.createdTransactions()[0]?.promo_code_id, null);
});

test("the discount counts when checking that the wallet can pay", async () => {
    const withCode = createScenario({ wallet: "15.00", promoCodes: [promoCode()] });
    const withoutCode = createScenario({ wallet: "15.00" });

    const purchase = await new TransactionService(withCode).checkout(userId, {
        promoCode: "SAVE5",
    });

    assert.equal(purchase.totalPrice, "15.00");
    assert.equal(withCode.walletBalance(), "0.00");
    await assert.rejects(new TransactionService(withoutCode).checkout(userId, {}), {
        status: 409,
        code: "INSUFFICIENT_FUNDS",
    });
});

test("an unusable promo code is refused and checkout changes nothing", async () => {
    const unusableCodes = [
        [],
        [promoCode({ expiration: new Date(Date.now() - oneHour) })],
        [promoCode({ active: false })],
    ];

    for (const promoCodes of unusableCodes) {
        const database = createScenario({ promoCodes });

        await assert.rejects(
            new TransactionService(database).checkout(userId, { promoCode: "SAVE5" }),
            { status: 400, code: "INVALID_PROMO_CODE" },
        );

        assert.equal(database.walletBalance(), "100.00");
        assert.equal(database.stockOf(1), 5);
        assert.equal(database.cartLineCount(), 1);
        assert.equal(database.createdTransactions().length, 0);
    }
});

test("a restricted promo code is refused to an unauthorized user and checkout changes nothing", async () => {
    const database = createScenario({
        promoCodes: [promoCode({ authorized_users: [{ id: 99 }] })],
    });

    await assert.rejects(
        new TransactionService(database).checkout(userId, { promoCode: "SAVE5" }),
        { status: 403, code: "PROMO_CODE_NOT_AUTHORIZED" },
    );

    assert.equal(database.walletBalance(), "100.00");
    assert.equal(database.stockOf(1), 5);
    assert.equal(database.createdTransactions().length, 0);
});
