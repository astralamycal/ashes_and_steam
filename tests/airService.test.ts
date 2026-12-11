import assert from "node:assert/strict";
import { test } from "node:test";
import { LogCategory, Type } from "../generated/prisma/enums.ts";
import { AirService } from "../src/services/colony/AirService.ts";

test("air service starts normal, triggers manual red alert, broadcasts, and clears", async () => {
    const logged: { type: Type; message: string; category: LogCategory; userId?: number }[] = [];
    const broadcasts: { room: string; type: string; alert: boolean; updatedAt: string }[] = [];

    const service = new AirService(
        {
            logEvent: async (type, message, category, options = {}) => {
                logged.push({ type, message, category, userId: options.userId });
                return undefined;
            },
        },
        ((room: string, type: string, data: { alert: boolean; updatedAt: string }) => {
            broadcasts.push({ room, type, alert: data.alert, updatedAt: data.updatedAt });
        }) as never,
        () => 0.99,
        { setActive: async () => undefined },
    );

    assert.equal(service.getStatus().alert, false);
    assert.equal(service.getStatus().level, 38);

    const triggered = await service.setManualAlert({ active: true, level: 85 }, 3);
    assert.equal(triggered.alert, true);
    assert.equal(triggered.manualAlert, true);
    assert.equal(triggered.level, 85);

    const cleared = await service.setManualAlert({ active: false }, 3);
    assert.equal(cleared.alert, false);
    assert.equal(cleared.manualAlert, false);
    assert.equal(cleared.level, 38);

    assert.deepEqual(logged, [
        {
            type: Type.WARNING,
            message: "Air toxicity red alert triggered",
            category: LogCategory.ALERT,
            userId: 3,
        },
        {
            type: Type.INFO,
            message: "Air toxicity alert cleared",
            category: LogCategory.ALERT,
            userId: 3,
        },
    ]);
    assert.deepEqual(broadcasts, [
        {
            room: "public",
            type: "air_quality",
            alert: true,
            updatedAt: triggered.updatedAt.toISOString(),
        },
        {
            room: "public",
            type: "air_quality",
            alert: false,
            updatedAt: cleared.updatedAt.toISOString(),
        },
    ]);
});
