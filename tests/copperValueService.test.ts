import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { CopperValueService } from "../src/services/CopperValueService.ts";

test("createValue calculates positive and negative trends from the latest rate", async () => {
    let latestValue: Prisma.Decimal | null = new Prisma.Decimal("18.50");
    let createdData: { value: string; trend: string } | undefined;
    const broadcasts: { room: string; type: string; data: unknown }[] = [];

    const service = new CopperValueService(
        {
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
        },
        { logEvent: async () => undefined },
        ((room: string, type: string, data: unknown) => {
            broadcasts.push({ room, type, data });
        }) as never,
    );

    const first = await service.createValue({ value: "20.25" });
    assert.deepEqual(createdData, { value: "20.25", trend: "1.75" });
    assert.equal(first.value, "20.25");
    assert.equal(first.trend, "1.75");
    assert.deepEqual(broadcasts[0], {
        room: "public",
        type: "copper_value",
        data: {
            id: 2,
            value: "20.25",
            trend: "1.75",
            date: "2026-01-02T00:00:00.000Z",
        },
    });

    latestValue = new Prisma.Decimal("20.25");
    const second = await service.createValue({ value: "19.00" });
    assert.deepEqual(createdData, { value: "19.00", trend: "-1.25" });
    assert.equal(second.trend, "-1.25");

    latestValue = null;
    const initial = await service.createValue({ value: "15.00" });
    assert.deepEqual(createdData, { value: "15.00", trend: "0.00" });
    assert.equal(initial.trend, "0.00");
});
