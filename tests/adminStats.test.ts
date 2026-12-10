import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { AdminTransactionService } from "../src/services/AdminTransactionService.ts";

const now = new Date("2026-12-10T15:00:00.000Z");
const paid = (date: string, total: string, promo: number | null = null) => ({
    date: new Date(date),
    total_price: new Prisma.Decimal(total),
    promo_code_id: promo,
});

test("stats group paid orders by UTC day and promo uses by week", async () => {
    let where: unknown;
    const service = new AdminTransactionService(undefined as never, {
        transaction: {
            findMany: async (args) => {
                where = args.where;
                return [
                    paid("2026-12-10T08:00:00.000Z", "6.20"),
                    paid("2026-12-10T23:59:59.000Z", "3.80", 1),
                    paid("2026-12-04T00:00:00.000Z", "10.00"),
                    paid("2026-12-03T23:59:59.000Z", "4.00", 1),
                    paid("2026-11-11T12:00:00.000Z", "1.00", 2),
                ];
            },
        },
    });

    const stats = await service.getStats(now);

    assert.deepEqual(where, {
        status: "PAID",
        date: { gte: new Date("2026-11-11T00:00:00.000Z") },
    });
    assert.equal(stats.sales.length, 7);
    assert.deepEqual(stats.sales[0], { start: "2026-12-04", orders: 1, copper: "10.00" });
    assert.deepEqual(stats.sales[6], { start: "2026-12-10", orders: 2, copper: "10.00" });
    assert.deepEqual(stats.promoUses, [
        { start: "2026-11-11", uses: 1 },
        { start: "2026-11-13", uses: 0 },
        { start: "2026-11-20", uses: 0 },
        { start: "2026-11-27", uses: 1 },
        { start: "2026-12-04", uses: 1 },
    ]);
});
