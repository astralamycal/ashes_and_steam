import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { CopperValueService } from "../src/services/CopperValueService.ts";

test("listValues limits the query to the requested number of days", async () => {
    let query: { where?: { date: { gte: Date } } } | undefined;
    const service = new CopperValueService({
        copperValue: {
            findMany: async (args) => {
                query = args;
                return [];
            },
            findFirst: async () => null,
            create: async () => {
                throw new Error("Not used in this test");
            },
        },
    });

    const before = Date.now();
    await service.listValues({ days: 30 });

    assert.ok(query?.where?.date.gte);
    const cutoff = query.where.date.gte.getTime();
    const expectedCutoff = before - 30 * 24 * 60 * 60 * 1000;
    assert.ok(Math.abs(cutoff - expectedCutoff) < 100);
});

test("createValue calculates positive and negative trends from the latest rate", async () => {
    let latestValue: Prisma.Decimal | null = new Prisma.Decimal("18.50");
    let createdData: { value: string; trend: string } | undefined;

    const service = new CopperValueService({
        copperValue: {
            findMany: async () => [],
            findFirst: async () =>
                latestValue === null
                    ? null
                    : {
                          id: 1,
                          value: latestValue,
                          trend: new Prisma.Decimal("0.00"),
                          date: new Date("2026-01-01T00:00:00Z"),
                      },
            create: async ({ data }) => {
                createdData = data;
                return {
                    id: 2,
                    value: new Prisma.Decimal(data.value),
                    trend: new Prisma.Decimal(data.trend),
                    date: new Date("2026-01-02T00:00:00Z"),
                };
            },
        },
    });

    const first = await service.createValue({ value: 20.25 });
    assert.deepEqual(createdData, { value: "20.25", trend: "1.75" });
    assert.equal(first.value, "20.25");
    assert.equal(first.trend, "1.75");

    latestValue = new Prisma.Decimal("20.25");
    const second = await service.createValue({ value: 19.0 });
    assert.deepEqual(createdData, { value: "19.00", trend: "-1.25" });
    assert.equal(second.trend, "-1.25");

    latestValue = null;
    const initial = await service.createValue({ value: 15 });
    assert.deepEqual(createdData, { value: "15.00", trend: "0.00" });
    assert.equal(initial.trend, "0.00");
});
