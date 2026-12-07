import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdminUserSchema } from "../src/models/adminUser.schema.ts";
import { createProductSchema } from "../src/models/product.schema.ts";
import { createPromoCodeSchema } from "../src/models/promoCode.schema.ts";

test("product prices and stock accept zero but reject negative values", () => {
    const product = {
        name: "Test product",
        description: "Test description",
        category_id: 1,
        unit_price: 0,
        stock: 0,
        image_url: "https://example.test/product.png",
    };

    assert.equal(createProductSchema.safeParse(product).success, true);
    assert.equal(createProductSchema.safeParse({ ...product, unit_price: -0.01 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...product, stock: -1 }).success, false);
});

test("wallet accepts zero but rejects negative values", () => {
    const user = {
        username: "test",
        email: "test@example.test",
        password: "password123",
    };

    assert.equal(createAdminUserSchema.safeParse({ ...user, wallet: 0 }).success, true);
    assert.equal(createAdminUserSchema.safeParse({ ...user, wallet: -0.01 }).success, false);
});

test("promo code discounts accept zero but reject negative values", () => {
    const promoCode = {
        code: "TEST",
        expiration: "2030-01-01T00:00:00.000Z",
    };

    assert.equal(createPromoCodeSchema.safeParse({ ...promoCode, discount: 0 }).success, true);
    assert.equal(createPromoCodeSchema.safeParse({ ...promoCode, discount: -0.01 }).success, false);
});
