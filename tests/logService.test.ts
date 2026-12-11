import assert from "node:assert/strict";
import { test } from "node:test";
import { LogCategory, Type } from "../generated/prisma/enums.ts";
import {
    isSafePublicLogMessage,
    LogService,
    LogServiceError,
} from "../src/services/colony/LogService.ts";

const sampleLog = {
    id: 1,
    type: Type.INFO,
    category: LogCategory.SURVIVOR,
    message: "System online",
    user_id: null,
    created_at: new Date("2026-12-03T12:00:00.000Z"),
};

test("logEvent creates a row that is public by definition and broadcasts camelCase ISO 8601 DTO", async () => {
    let createdData: unknown;
    const broadcasts: { room: string; type: string; data: unknown }[] = [];
    const service = new LogService(
        {
            log: {
                create: async ({ data }) => {
                    createdData = data;
                    return sampleLog;
                },
                findMany: async () => [],
                count: async () => 0,
            },
        },
        ((room: string, type: string, data: unknown) => {
            broadcasts.push({ room, type, data });
        }) as never,
    );

    const result = await service.logEvent(Type.INFO, " System online ", LogCategory.SURVIVOR);

    assert.deepEqual(result, sampleLog);
    assert.deepEqual(createdData, {
        type: Type.INFO,
        category: LogCategory.SURVIVOR,
        message: "System online",
        user_id: null,
    });
    assert.deepEqual(broadcasts, [
        {
            room: "public",
            type: "log",
            data: {
                id: 1,
                type: Type.INFO,
                category: LogCategory.SURVIVOR,
                message: "System online",
                createdAt: "2026-12-03T12:00:00.000Z",
            },
        },
    ]);
});

test("logEvent rejects messages containing private data", async () => {
    let createCalled = false;
    const service = new LogService({
        log: {
            create: async () => {
                createCalled = true;
                return sampleLog;
            },
            findMany: async () => [],
            count: async () => 0,
        },
    });

    await assert.rejects(
        service.logEvent(Type.INFO, "Contact person@example.test", LogCategory.SURVIVOR),
        {
            code: "INVALID_INPUT",
        },
    );
    assert.equal(createCalled, false);
});

test("logEvent rejects an empty message before calling the database", async () => {
    let createCalled = false;
    const service = new LogService({
        log: {
            create: async () => {
                createCalled = true;
                return sampleLog;
            },
            findMany: async () => [],
            count: async () => 0,
        },
    });

    await assert.rejects(service.logEvent(Type.INFO, "  ", LogCategory.SURVIVOR), {
        code: "INVALID_INPUT",
    });
    assert.equal(createCalled, false);
});

test("public-message validation rejects codes, passwords, and IP addresses", () => {
    assert.equal(isSafePublicLogMessage("Verification code: 123456"), false);
    assert.equal(isSafePublicLogMessage("Password reset requested"), false);
    assert.equal(isSafePublicLogMessage("Connection from 192.168.1.25"), false);
    assert.equal(isSafePublicLogMessage("The colony event begins tonight"), true);
    assert.equal(isSafePublicLogMessage("Code 2FA refusé"), true);
    assert.equal(isSafePublicLogMessage("Code 2FA refusé: 123456"), false);
});

test("getLogs marks every row public", async () => {
    const service = new LogService({
        log: {
            create: async () => sampleLog,
            findMany: async () => [sampleLog],
            count: async () => 1,
        },
    });

    assert.deepEqual(await service.getLogs(), {
        logs: [
            {
                id: sampleLog.id,
                type: sampleLog.type,
                category: sampleLog.category,
                message: sampleLog.message,
                userId: null,
                createdAt: sampleLog.created_at,
            },
        ],
        total: 1,
    });
});

test("getLogs wraps rejected database promises and preserves their cause", async () => {
    const databaseError = new Error("connection failed");
    const service = new LogService({
        log: {
            create: async () => sampleLog,
            findMany: async () => Promise.reject(databaseError),
            count: async () => 0,
        },
    });

    await assert.rejects(service.getLogs(), (error: unknown) => {
        assert.ok(error instanceof LogServiceError);
        assert.equal(error.code, "DATABASE_ERROR");
        assert.equal(error.cause, databaseError);
        return true;
    });
});

test("logEvent reports write failures without throwing", async () => {
    const databaseError = new Error("connection failed");
    const originalConsoleError = console.error;
    const reportedErrors: unknown[][] = [];
    console.error = (...args: unknown[]) => reportedErrors.push(args);
    try {
        const service = new LogService({
            log: {
                create: async () => Promise.reject(databaseError),
                findMany: async () => [],
                count: async () => 0,
            },
        });

        assert.equal(
            await service.logEvent(Type.INFO, "System online", LogCategory.SURVIVOR),
            undefined,
        );
        assert.equal(reportedErrors.length, 1);
        assert.equal(reportedErrors[0][1], databaseError);
    } finally {
        console.error = originalConsoleError;
    }
});
