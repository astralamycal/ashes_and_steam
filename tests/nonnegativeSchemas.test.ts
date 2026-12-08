import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdminUserSchema } from "../src/shared/schemas/adminUser.schema.ts";
import { createCopperValueSchema } from "../src/shared/schemas/copperValue.schema.ts";
import { createProductSchema } from "../src/shared/schemas/product.schema.ts";
import { createPromoCodeSchema } from "../src/shared/schemas/promoCode.schema.ts";

test("product prices and stock accept zero but reject negative values", () => {
    const product = {
        name: "Test product",
        description: "Test description",
        categoryId: 1,
        unitPrice: "0.00",
        stock: 0,
        imageUrl: "https://example.test/product.png",
    };

    const parsed = createProductSchema.safeParse(product);
    assert.equal(parsed.success, true);
    if (parsed.success) {
        assert.equal(parsed.data.unitPrice, "0.00");
        assert.equal(typeof parsed.data.unitPrice, "string");
    }
    assert.equal(createProductSchema.safeParse({ ...product, unitPrice: "12.5" }).success, false);
    assert.equal(createProductSchema.safeParse({ ...product, unitPrice: "01.00" }).success, false);
    assert.equal(
        createProductSchema.safeParse({ ...product, unitPrice: "100000000.00" }).success,
        false,
    );
    assert.equal(createProductSchema.safeParse({ ...product, unitPrice: "-0.01" }).success, false);
    assert.equal(createProductSchema.safeParse({ ...product, unitPrice: 0 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...product, stock: -1 }).success, false);
});

test("wallet accepts zero but rejects negative values", () => {
    const user = {
        username: "test",
        email: "test@example.test",
        password: "password123",
    };

    const parsed = createAdminUserSchema.safeParse({ ...user, wallet: "0.00" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
        assert.equal(parsed.data.wallet, "0.00");
    }
    assert.equal(createAdminUserSchema.safeParse({ ...user, wallet: 10 }).success, false);
    assert.equal(createAdminUserSchema.safeParse({ ...user, wallet: "-0.01" }).success, false);
});

test("promo code discounts accept zero but reject negative values", () => {
    const promoCode = {
        code: "TEST",
        expiration: "2030-01-01T00:00:00.000Z",
    };

    const parsed = createPromoCodeSchema.safeParse({ ...promoCode, discount: "0.00" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
        assert.equal(parsed.data.discount, "0.00");
    }
    assert.equal(createPromoCodeSchema.safeParse({ ...promoCode, discount: 5 }).success, false);
    assert.equal(
        createPromoCodeSchema.safeParse({ ...promoCode, discount: "-0.01" }).success,
        false,
    );
});

test("copper value requires a positive decimal string", () => {
    const parsed = createCopperValueSchema.safeParse({ value: "12.50" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
        assert.equal(parsed.data.value, "12.50");
    }
    assert.equal(createCopperValueSchema.safeParse({ value: "0.00" }).success, false);
    assert.equal(createCopperValueSchema.safeParse({ value: 12.5 }).success, false);
});
