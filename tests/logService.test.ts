import assert from "node:assert/strict";
import { test } from "node:test";
import { Type } from "../generated/prisma/enums.ts";
import { LogService, LogServiceError } from "../src/services/ws/LogService.ts";

const sampleLog = {
    id: 1,
    type: Type.INFO,
    message: "System online",
    public: true,
    user_id: null,
    created_at: new Date("2026-12-03T12:00:00.000Z"),
};

test("addLog trims messages and returns the created record", async () => {
    let createdData: unknown;
    const service = new LogService({
        log: {
            create: async ({ data }) => {
                createdData = data;
                return sampleLog;
            },
            findMany: async () => [],
        },
    });

    const result = await service.addLog({
        type: Type.INFO,
        message: " System online ",
        public: true,
    });

    assert.deepEqual(result, sampleLog);
    assert.deepEqual(createdData, {
        type: Type.INFO,
        message: "System online",
        public: true,
        user_id: null,
    });
});

test("addLog rejects invalid input before calling the database", async () => {
    let createCalled = false;
    const service = new LogService({
        log: {
            create: async () => {
                createCalled = true;
                return sampleLog;
            },
            findMany: async () => [],
        },
    });

    await assert.rejects(service.addLog({ type: Type.INFO, message: "  " }), {
        code: "INVALID_INPUT",
    });
    assert.equal(createCalled, false);
});

test("getLogs returns fulfilled query results", async () => {
    const service = new LogService({
        log: {
            create: async () => sampleLog,
            findMany: async () => [sampleLog],
        },
    });

    assert.deepEqual(await service.getLogs({ publicOnly: true }), [sampleLog]);
});

test("getLogs wraps rejected database promises and preserves their cause", async () => {
    const databaseError = new Error("connection failed");
    const service = new LogService({
        log: {
            create: async () => sampleLog,
            findMany: async () => Promise.reject(databaseError),
        },
    });

    await assert.rejects(service.getLogs(), (error: unknown) => {
        assert.ok(error instanceof LogServiceError);
        assert.equal(error.code, "DATABASE_ERROR");
        assert.equal(error.cause, databaseError);
        return true;
    });
});
