import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import { ProductService } from "../src/services/ProductService.ts";

test("an editor cannot update product fields other than price or stock", async () => {
    let databaseCalled = false;
    const rejectIfCalled = async () => {
        databaseCalled = true;
        throw new Error("Database should not be called");
    };
    const service = new ProductService({
        category: { findUnique: rejectIfCalled },
        product: {
            findMany: rejectIfCalled,
            findUnique: rejectIfCalled,
            create: rejectIfCalled,
            update: rejectIfCalled,
            delete: rejectIfCalled,
        },
        productPrice: { create: rejectIfCalled, findMany: rejectIfCalled },
        $transaction: rejectIfCalled,
    });

    await assert.rejects(
        service.updateProduct(1, { name: "Updated name" }, "Editor"),
        (error: unknown) =>
            error instanceof ApiServiceError &&
            error.status === 403 &&
            error.code === "PRODUCT_UPDATE_FORBIDDEN",
    );
    assert.equal(databaseCalled, false);
});

test("liked product queries are scoped to the requesting user", async () => {
    let queryFilter: unknown;
    const rejectIfCalled = async () => {
        throw new Error("Unexpected database operation");
    };
    const service = new ProductService({
        category: { findUnique: rejectIfCalled },
        product: {
            findMany: async (args) => {
                queryFilter = args.where;
                return [];
            },
            findUnique: rejectIfCalled,
            create: rejectIfCalled,
            update: rejectIfCalled,
            delete: rejectIfCalled,
        },
        productPrice: { create: rejectIfCalled, findMany: rejectIfCalled },
        $transaction: rejectIfCalled,
    });

    assert.deepEqual(await service.listLikedProducts(42), []);
    assert.deepEqual(queryFilter, { productLikes: { some: { user_id: 42 } } });
});

test("product price history is returned chronologically with fixed-precision prices", async () => {
    const olderDate = new Date("2026-01-01T00:00:00Z");
    const newerDate = new Date("2026-01-02T00:00:00Z");
    let historyQuery: unknown;
    const product = {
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
    const rejectIfCalled = async () => {
        throw new Error("Unexpected database operation");
    };
    const service = new ProductService({
        category: { findUnique: rejectIfCalled },
        product: {
            findMany: rejectIfCalled,
            findUnique: async () => product,
            create: rejectIfCalled,
            update: rejectIfCalled,
            delete: rejectIfCalled,
        },
        productPrice: {
            create: rejectIfCalled,
            findMany: async (args) => {
                historyQuery = args;
                return [
                    { id: 2, price: new Prisma.Decimal("3.00"), created_at: newerDate },
                    { id: 1, price: new Prisma.Decimal("2.50"), created_at: olderDate },
                ];
            },
        },
        $transaction: rejectIfCalled,
    });

    assert.deepEqual(await service.getProductPriceHistory(1), [
        { id: 1, price: "2.50", createdAt: olderDate },
        { id: 2, price: "3.00", createdAt: newerDate },
    ]);
    assert.deepEqual(historyQuery, {
        where: { product_id: 1 },
        orderBy: { created_at: "asc" },
        select: { id: true, price: true, created_at: true },
    });
});

test("getProduct atomically increments product view count", async () => {
    let updateArgs: unknown;
    const updatedProduct = {
        id: 1,
        name: "Water",
        description: "Bottled water",
        category_id: 1,
        unit_price: new Prisma.Decimal("2.50"),
        stock: 10,
        image_url: "https://example.test/water.png",
        like: 0,
        vue: 1,
        category: { id: 1, name: "Supplies" },
    };
    const rejectIfCalled = async () => {
        throw new Error("Unexpected database operation");
    };
    const service = new ProductService({
        category: { findUnique: rejectIfCalled },
        product: {
            findMany: rejectIfCalled,
            findUnique: rejectIfCalled,
            create: rejectIfCalled,
            update: async (args) => {
                updateArgs = args;
                return updatedProduct;
            },
            delete: rejectIfCalled,
        },
        productPrice: { create: rejectIfCalled, findMany: rejectIfCalled },
        $transaction: rejectIfCalled,
    });

    const result = await service.getProduct(1);

    assert.equal(result.vue, 1);
    assert.deepEqual((updateArgs as { data: unknown }).data, { vue: { increment: 1 } });
});
