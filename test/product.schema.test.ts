import assert from "node:assert/strict";
import { test } from "node:test";
import { createProductSchema, updateProductSchema } from "../src/models/product.schema.ts";

const validProduct = {
    name: "T-shirt noir",
    description: "Coton bio",
    unit_price: 19.99,
    stock: 50,
    image_url: "https://example.com/tshirt.jpg",
};

test("createProductSchema accepts a valid product", () => {
    assert.equal(createProductSchema.safeParse(validProduct).success, true);
});

test("createProductSchema rejects fields the client must not set", () => {
    assert.equal(createProductSchema.safeParse({ ...validProduct, like: 10 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...validProduct, vue: 10 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...validProduct, id: 1 }).success, false);
});

test("createProductSchema rejects invalid prices and stock", () => {
    assert.equal(createProductSchema.safeParse({ ...validProduct, unit_price: 0 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...validProduct, unit_price: -5 }).success, false);
    assert.equal(
        createProductSchema.safeParse({ ...validProduct, unit_price: 1.234 }).success,
        false,
    );
    assert.equal(createProductSchema.safeParse({ ...validProduct, stock: -1 }).success, false);
    assert.equal(createProductSchema.safeParse({ ...validProduct, stock: 1.5 }).success, false);
});

test("createProductSchema accepts prices with two decimals despite float rounding", () => {
    for (const unit_price of [0.29, 1.15, 19.99]) {
        assert.equal(createProductSchema.safeParse({ ...validProduct, unit_price }).success, true);
    }
});

test("updateProductSchema accepts a partial update", () => {
    assert.equal(updateProductSchema.safeParse({ stock: 10 }).success, true);
});

test("updateProductSchema rejects an empty update", () => {
    assert.equal(updateProductSchema.safeParse({}).success, false);
});

test("updateProductSchema rejects fields the client must not set", () => {
    assert.equal(updateProductSchema.safeParse({ like: 5 }).success, false);
    assert.equal(updateProductSchema.safeParse({ stock: 10, vue: 5 }).success, false);
});
