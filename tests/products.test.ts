import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { ProductService } from "../src/services/catalog/ProductService.ts";
import { setPriceRefresher } from "../src/services/economy/pricing.ts";
import type { CreateProductInput } from "../src/shared/schemas/product.schema.ts";

interface TestProduct {
    id: number;
    name: string;
    description: string;
    category_id: number;
    unit_price: Prisma.Decimal;
    stock: number;
    image_url: string;
    like: number;
    vue: number;
    category: { id: number; name: string };
}

interface PriceHistoryRow {
    id: number;
    product_id: number;
    price: Prisma.Decimal;
    created_at: Date;
}

const copperCategory = { id: 1, name: "Copper" };

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError("database error", {
        code,
        clientVersion: "test",
    });
}

function product(overrides: Partial<TestProduct> = {}): TestProduct {
    return {
        id: 1,
        name: "Copper cup",
        description: "A cup",
        category_id: copperCategory.id,
        unit_price: new Prisma.Decimal("10.00"),
        stock: 10,
        image_url: "/images/copper-cup.png",
        like: 0,
        vue: 0,
        category: copperCategory,
        ...overrides,
    };
}

function createProductInput(overrides: Partial<CreateProductInput> = {}): CreateProductInput {
    return {
        name: "Steam valve",
        description: "A valve",
        categoryId: copperCategory.id,
        unitPrice: 25,
        stock: 4,
        imageUrl: "/images/steam-valve.png",
        ...overrides,
    } as CreateProductInput;
}

function createProductDatabase(
    initialProducts: TestProduct[] = [],
    options: { referencedProductIds?: number[]; failPriceInsert?: boolean } = {},
) {
    let products = new Map(initialProducts.map((item) => [item.id, { ...item }]));
    let prices: PriceHistoryRow[] = [];
    let nextId = Math.max(0, ...products.keys()) + 1;
    let nextPriceId = 1;

    const operations = {
        product: {
            findMany: async (_args?: { orderBy?: { id: "asc" }; select?: unknown }) =>
                [...products.values()].sort((a, b) => a.id - b.id),
            findUnique: async ({ where }: { where: { id: number }; select?: unknown }) =>
                products.get(where.id) ?? null,
            create: async ({
                data,
            }: {
                data: {
                    name: string;
                    description: string;
                    category_id: number;
                    unit_price: string;
                    stock: number;
                    image_url: string;
                    base_price: string;
                };
                select?: unknown;
            }) => {
                if ([...products.values()].some((item) => item.name === data.name)) {
                    throw knownError("P2002");
                }
                const created = product({
                    name: data.name,
                    description: data.description,
                    category_id: data.category_id,
                    unit_price: new Prisma.Decimal(data.unit_price),
                    stock: data.stock,
                    image_url: data.image_url,
                    id: nextId++,
                });
                products.set(created.id, created);
                return created;
            },
            update: async ({
                where,
                data,
            }: {
                where: { id: number };
                data:
                    | {
                          name?: string;
                          description?: string;
                          category_id?: number;
                          unit_price?: string;
                          stock?: number;
                          image_url?: string;
                      }
                    | { vue: { increment: number } };
                select?: unknown;
            }) => {
                const existing = products.get(where.id);
                if (!existing) {
                    throw knownError("P2025");
                }
                if ("vue" in data && data.vue && "increment" in data.vue) {
                    const updated = { ...existing, vue: existing.vue + data.vue.increment };
                    products.set(where.id, updated);
                    return updated;
                }
                const patch = data as {
                    name?: string;
                    description?: string;
                    category_id?: number;
                    unit_price?: string;
                    stock?: number;
                    image_url?: string;
                };
                const updated: TestProduct = {
                    ...existing,
                    ...(patch.name !== undefined ? { name: patch.name } : {}),
                    ...(patch.description !== undefined ? { description: patch.description } : {}),
                    ...(patch.category_id !== undefined ? { category_id: patch.category_id } : {}),
                    ...(patch.stock !== undefined ? { stock: patch.stock } : {}),
                    ...(patch.image_url !== undefined ? { image_url: patch.image_url } : {}),
                    ...(patch.unit_price !== undefined
                        ? { unit_price: new Prisma.Decimal(patch.unit_price) }
                        : {}),
                };
                products.set(where.id, updated);
                return updated;
            },
            delete: async ({ where }: { where: { id: number }; select?: unknown }) => {
                const existing = products.get(where.id);
                if (!existing) {
                    throw knownError("P2025");
                }
                if (options.referencedProductIds?.includes(where.id)) {
                    throw knownError("P2003");
                }
                products.delete(where.id);
                return existing;
            },
        },
        productPrice: {
            create: async ({ data }: { data: { product_id: number; price: string | number } }) => {
                if (options.failPriceInsert) {
                    throw new Error("price history unavailable");
                }
                prices.push({
                    id: nextPriceId++,
                    product_id: data.product_id,
                    price: new Prisma.Decimal(data.price),
                    created_at: new Date(),
                });
            },
            findMany: async (_args: {
                where: { product_id: number };
                orderBy?: { created_at: "asc" };
                select?: unknown;
            }) => prices.filter((entry) => entry.product_id === _args.where.product_id),
        },
    };

    return {
        ...operations,
        category: {
            findUnique: async ({ where }: { where: { id: number }; select?: unknown }) =>
                where.id === copperCategory.id ? { id: copperCategory.id } : null,
        },
        $transaction: async <T>(callback: (transaction: typeof operations) => Promise<T>) => {
            const productsSnapshot = new Map(
                [...products.entries()].map(([id, item]) => [id, { ...item }]),
            );
            const pricesSnapshot = [...prices];
            try {
                return await callback(operations);
            } catch (error) {
                products = productsSnapshot;
                prices = pricesSnapshot;
                throw error;
            }
        },
        storedProducts: () => [...products.values()],
        priceHistory: () =>
            prices.map((entry) => ({
                product_id: entry.product_id,
                price: Number(entry.price),
            })),
    };
}

test("listProducts returns every product ordered by id", async () => {
    const database = createProductDatabase([
        product({ id: 3, name: "Gear" }),
        product({ id: 1, name: "Cup" }),
    ]);

    const products = await new ProductService(database).listProducts();

    assert.deepEqual(
        products.map((item) => item.id),
        [1, 3],
    );
});

test("getProduct returns the product and rejects an unknown id", async () => {
    const service = new ProductService(createProductDatabase([product({ id: 5 })]));

    assert.equal((await service.getProduct(5)).id, 5);
    await assert.rejects(service.getProduct(999), { code: "PRODUCT_NOT_FOUND" });
});

test("createProduct stores the product and records its first price in the history", async () => {
    const database = createProductDatabase();

    const created = await new ProductService(database).createProduct(createProductInput());

    assert.equal(database.storedProducts().length, 1);
    assert.deepEqual(database.priceHistory(), [{ product_id: created.id, price: 25 }]);
});

test("createProduct rejects an unknown category and stores nothing", async () => {
    const database = createProductDatabase();
    const service = new ProductService(database);

    await assert.rejects(service.createProduct(createProductInput({ categoryId: 99 })), {
        code: "CATEGORY_NOT_FOUND",
    });

    assert.equal(database.storedProducts().length, 0);
});

test("createProduct rejects a name that already exists", async () => {
    const database = createProductDatabase([product({ name: "Steam valve" })]);

    await assert.rejects(new ProductService(database).createProduct(createProductInput()), {
        code: "PRODUCT_NAME_TAKEN",
    });
});

test("createProduct leaves no product behind when the price history cannot be written", async () => {
    const database = createProductDatabase([], { failPriceInsert: true });

    await assert.rejects(new ProductService(database).createProduct(createProductInput()));

    assert.equal(database.storedProducts().length, 0);
});

test("getProduct counts a view only when asked and then refreshes the price", async () => {
    const database = createProductDatabase([product({ id: 5 })]);
    const service = new ProductService(database);
    const targets: unknown[] = [];
    setPriceRefresher(async (target) => {
        targets.push(target);
        return [];
    });
    try {
        await service.getProduct(5);
        assert.equal(database.storedProducts()[0]?.vue, 0);
        assert.deepEqual(targets, []);

        await service.getProduct(5, { countView: true });
        assert.equal(database.storedProducts()[0]?.vue, 1);
        assert.deepEqual(targets, [[5]]);
    } finally {
        setPriceRefresher();
    }
});

test("updateProduct stores the typed price as base price and asks for a price refresh", async () => {
    const database = createProductDatabase([product({ id: 7 })]);
    const service = new ProductService(database);
    const updates: unknown[] = [];
    const update = database.product.update;
    database.product.update = async (args) => {
        updates.push(args.data);
        return update(args);
    };
    const targets: unknown[] = [];
    setPriceRefresher(async (target) => {
        targets.push(target);
        return [{ productId: 7, name: "Steam valve", price: "13.10" }];
    });
    try {
        await service.updateProduct(7, { name: "Brass valve" }, "Admin");
        assert.deepEqual(targets, []);

        const updated = await service.updateProduct(7, { unitPrice: "12.50" }, "Admin");
        assert.deepEqual(updates[updates.length - 1], { base_price: "12.50" });
        assert.deepEqual(targets, [[7]]);
        assert.equal(updated.unit_price.toFixed(2), "13.10");

        await service.updateProduct(7, { stock: 3 }, "Admin");
        assert.deepEqual(targets, [[7], [7]]);
        assert.deepEqual(database.priceHistory(), []);
    } finally {
        setPriceRefresher();
    }
});

test("updateProduct rejects an unknown product or category", async () => {
    const service = new ProductService(createProductDatabase([product({ id: 7 })]));

    await assert.rejects(service.updateProduct(999, { stock: 1 }, "Admin"), {
        code: "PRODUCT_NOT_FOUND",
    });
    await assert.rejects(service.updateProduct(7, { categoryId: 99 }, "Admin"), {
        code: "CATEGORY_NOT_FOUND",
    });
});

test("deleteProduct removes the product, rejects an unknown id and protects ordered products", async () => {
    const database = createProductDatabase([product({ id: 1 }), product({ id: 2, name: "Gear" })], {
        referencedProductIds: [2],
    });
    const service = new ProductService(database);

    await service.deleteProduct(1);
    assert.deepEqual(
        database.storedProducts().map((item) => item.id),
        [2],
    );

    await assert.rejects(service.deleteProduct(999), { code: "PRODUCT_NOT_FOUND" });
    await assert.rejects(service.deleteProduct(2), { code: "PRODUCT_IN_USE" });
    assert.equal(database.storedProducts().length, 1);
});
