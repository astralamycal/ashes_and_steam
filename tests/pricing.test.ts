import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import {
    applyPriceChanges,
    computePrice,
    createDatabasePriceRefresher,
    refreshAllPrices,
    refreshProductPrice,
    setPriceRefresher,
    signalPriceChange,
    type PriceInputs,
    type PriceRefreshDatabase,
    type PricingDatabase,
} from "../src/services/economy/pricing.ts";

const quiet: PriceInputs = {
    basePrice: "20.00",
    views: 0,
    likes: 0,
    recentPurchases: 0,
    stock: 40,
    copper: "18.70",
    copperReference: "18.70",
};

const price = (overrides: Partial<PriceInputs> = {}) =>
    computePrice({ ...quiet, ...overrides }).toFixed(2);

test("computePrice gives the worked examples of docs/variation-prix.md", () => {
    assert.equal(price(), "20.00");
    assert.equal(
        price({ views: 120, likes: 15, recentPurchases: 6, stock: 4, copper: "18.90" }),
        "31.84",
    );
    assert.equal(
        price({ views: 120, likes: 14, recentPurchases: 6, stock: 4, copper: "18.90" }),
        "31.77",
    );
    assert.equal(
        price({ views: 120, likes: 15, recentPurchases: 0, stock: 4, copper: "18.90" }),
        "27.51",
    );
    assert.equal(
        price({ views: 2000, likes: 300, recentPurchases: 60, stock: 0, copper: "15.00" }),
        "40.00",
    );
});

test("computePrice never leaves [0.5 × base ; 2 × base], even with extreme values", () => {
    const extremes: Partial<PriceInputs>[] = [
        { views: 1e9, likes: 1e6, recentPurchases: 1e6, stock: 0, copper: "0.01" },
        { views: 0, likes: 0, recentPurchases: 0, stock: 1e6, copper: "1000000" },
        { views: -5, likes: -5, recentPurchases: -5, stock: 40 },
    ];
    for (const overrides of extremes) {
        const value = computePrice({ ...quiet, ...overrides });
        assert.ok(value.gte("10.00"), `${value.toFixed(2)} is below the floor`);
        assert.ok(value.lte("40.00"), `${value.toFixed(2)} is above the ceiling`);
    }
    assert.equal(
        price({ views: 1e9, likes: 1e6, recentPurchases: 1e6, stock: 0, copper: "0.01" }),
        "40.00",
    );
});

test("computePrice rounds to the cent", () => {
    const value = computePrice({ ...quiet, views: 7, likes: 3, recentPurchases: 2 });
    assert.equal(value.decimalPlaces() <= 2, true);
});

test("a like then an unlike give back exactly the starting price", () => {
    const before = price({ likes: 3 });
    assert.notEqual(price({ likes: 4 }), before);
    assert.equal(price({ likes: 3 }), before);
});

test("a purchase weighs more than a like, which weighs more than a view", () => {
    const view = Number(price({ views: 1 }));
    const like = Number(price({ likes: 1 }));
    const purchase = Number(price({ recentPurchases: 1 }));
    assert.ok(view < like && like < purchase);
});

test("stock: no effect from 10 units, +20 % on the last one", () => {
    assert.equal(price({ stock: 10 }), "20.00");
    assert.equal(price({ stock: 500 }), "20.00");
    assert.equal(price({ stock: 5 }), "22.00");
    assert.equal(price({ stock: 0 }), "24.00");
});

test("copper: no effect at the reference, opposite direction, effect kept within ±20 %", () => {
    assert.equal(price({ copper: "18.70" }), "20.00");
    assert.equal(price({ copper: "20.57" }), "19.00");
    assert.equal(price({ copper: "1000" }), "16.00");
    assert.equal(price({ copper: "0" }), "24.00");
    assert.equal(price({ copper: "18.70", copperReference: "0" }), "20.00");
});

function fakeDatabase(
    options: { unitPrice?: string; soldQuantity?: number | null; copper?: string | null } = {},
) {
    const calls = {
        updates: [] as { id: number; unit_price: Prisma.Decimal }[],
        history: [] as { product_id: number; price: Prisma.Decimal }[],
        soldSince: [] as Date[],
        copperReads: 0,
    };
    const product = (id: number) => ({
        id,
        name: `Produit ${id}`,
        base_price: new Prisma.Decimal("20.00"),
        unit_price: new Prisma.Decimal(options.unitPrice ?? "20.00"),
        vue: 0,
        like: 0,
        stock: 40,
    });
    const db = {
        product: {
            findUniqueOrThrow: async (args: { where: { id: number } }) => product(args.where.id),
            findMany: async () => [{ id: 1 }, { id: 2 }],
            update: async (args: {
                where: { id: number };
                data: { unit_price: Prisma.Decimal };
            }) => {
                calls.updates.push({ id: args.where.id, unit_price: args.data.unit_price });
                return product(args.where.id);
            },
        },
        productTransaction: {
            aggregate: async (args: {
                where: { transaction: { is: { date: { gte: Date } } } };
            }) => {
                calls.soldSince.push(args.where.transaction.is.date.gte);
                return { _sum: { quantity: options.soldQuantity ?? null } };
            },
        },
        copperValue: {
            findFirst: async () => {
                calls.copperReads += 1;
                return options.copper === null
                    ? null
                    : { value: new Prisma.Decimal(options.copper ?? "18.70") };
            },
            aggregate: async () => ({ _avg: { value: new Prisma.Decimal("18.70") } }),
        },
        productPrice: {
            create: async (args: { data: { product_id: number; price: Prisma.Decimal } }) => {
                calls.history.push(args.data);
                return args.data;
            },
        },
    };
    return { db: db as unknown as PricingDatabase, calls };
}

test("refreshProductPrice writes nothing when the price does not change", async () => {
    const { db, calls } = fakeDatabase({ unitPrice: "20.00" });
    assert.equal(await refreshProductPrice(db, 1), null);
    assert.equal(calls.updates.length, 0);
    assert.equal(calls.history.length, 0);
});

test("refreshProductPrice updates the price and adds one history line", async () => {
    const { db, calls } = fakeDatabase({ unitPrice: "20.00", soldQuantity: 6 });
    const change = await refreshProductPrice(db, 1);
    assert.deepEqual(change, { productId: 1, name: "Produit 1", price: "23.89" });
    assert.equal(calls.updates.length, 1);
    assert.equal(calls.updates[0]?.unit_price.toFixed(2), "23.89");
    assert.equal(calls.history.length, 1);
    assert.equal(calls.history[0]?.price.toFixed(2), "23.89");
});

test("refreshProductPrice only counts purchases of the last 7 days", async () => {
    const now = new Date("2026-12-08T12:00:00Z");
    const { db, calls } = fakeDatabase();
    await refreshProductPrice(db, 1, { now });
    assert.equal(calls.soldSince[0]?.toISOString(), "2026-12-01T12:00:00.000Z");
});

test("refreshProductPrice ignores copper when no rate exists yet", async () => {
    const { db } = fakeDatabase({ copper: null });
    assert.equal(await refreshProductPrice(db, 1), null);
});

test("refreshAllPrices reads the copper rate once and refreshes every product", async () => {
    const { db, calls } = fakeDatabase({ copper: "20.57" });
    const changes = await refreshAllPrices(db);
    assert.equal(calls.copperReads, 1);
    assert.deepEqual(
        changes.map((change) => [change.productId, change.price]),
        [
            [1, "19.00"],
            [2, "19.00"],
        ],
    );
});

test("applyPriceChanges passes new prices to the Red Alert service", () => {
    const received: [number, string, string | number][] = [];
    applyPriceChanges([{ productId: 3, name: "Lampe", price: "24.00" }, null], {
        updateProductPrice: (id, name, value) => {
            received.push([id, name, value]);
        },
    });
    assert.deepEqual(received, [[3, "Lampe", "24.00"]]);
});

function transactionOver(db: PricingDatabase): PriceRefreshDatabase {
    const transactional = {
        $transaction: async <T>(callback: (transaction: PricingDatabase) => Promise<T>) =>
            callback(db),
    };
    return transactional as unknown as PriceRefreshDatabase;
}

test("signalPriceChange does nothing until a refresher is set", async () => {
    setPriceRefresher();
    assert.deepEqual(await signalPriceChange([1]), []);
});

test("signalPriceChange passes the target to the refresher and returns its changes", async () => {
    const targets: unknown[] = [];
    setPriceRefresher(async (target) => {
        targets.push(target);
        return [{ productId: 1, name: "Lampe", price: "21.00" }];
    });
    try {
        assert.deepEqual(await signalPriceChange([1]), [
            { productId: 1, name: "Lampe", price: "21.00" },
        ]);
        assert.deepEqual(targets, [[1]]);
    } finally {
        setPriceRefresher();
    }
});

test("signalPriceChange keeps the action alive when the refresh fails", async () => {
    const originalError = console.error;
    console.error = () => {};
    setPriceRefresher(async () => {
        throw new Error("database down");
    });
    try {
        assert.deepEqual(await signalPriceChange("all"), []);
    } finally {
        console.error = originalError;
        setPriceRefresher();
    }
});

test("the database refresher refreshes each product once and updates Red Alert prices", async () => {
    const { db, calls } = fakeDatabase({ soldQuantity: 6 });
    const alerted: number[] = [];
    const refresher = createDatabasePriceRefresher(transactionOver(db), {
        updateProductPrice: (productId) => {
            alerted.push(productId);
        },
    });

    const changes = await refresher([1, 1, 2]);

    assert.deepEqual(
        changes.map((change) => change.productId),
        [1, 2],
    );
    assert.equal(calls.copperReads, 1);
    assert.deepEqual(alerted, [1, 2]);
});

test("the database refresher recalculates every product for a new copper rate", async () => {
    const { db } = fakeDatabase({ copper: "20.57" });
    const refresher = createDatabasePriceRefresher(transactionOver(db), {
        updateProductPrice: () => {},
    });

    const changes = await refresher("all");

    assert.deepEqual(
        changes.map((change) => [change.productId, change.price]),
        [
            [1, "19.00"],
            [2, "19.00"],
        ],
    );
});
