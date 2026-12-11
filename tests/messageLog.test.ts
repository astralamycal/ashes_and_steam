import assert from "node:assert/strict";
import { test } from "node:test";
import { LogCategory } from "../generated/prisma/enums.ts";
import { LogService } from "../src/services/colony/LogService.ts";
import { MessageService, MessageServiceError } from "../src/services/colony/MessageService.ts";

test("message creation uses the supplied session user as sender", async () => {
    let savedMessage:
        { content: string; sender_id: number; receiver_id: number | null } | undefined;
    const service = new MessageService({
        message: {
            findMany: async () => [],
            count: async () => 0,
            create: async ({ data }) => {
                savedMessage = data;
                return {
                    id: 8,
                    content: data.content,
                    sender_id: data.sender_id,
                    receiver_id: data.receiver_id,
                    created_at: new Date("2026-01-01T00:00:00Z"),
                    sender: { id: data.sender_id, username: "editor" },
                    receiver: null,
                };
            },
        },
        user: { findUnique: async ({ where }) => ({ id: where.id }) },
    });

    await service.createMessage(12, { content: "Announcement" });

    assert.deepEqual(savedMessage, {
        content: "Announcement",
        sender_id: 12,
        receiver_id: null,
    });
});

test("a new message is broadcast to the staff room as a camelCase DTO", async () => {
    const broadcasts: { room: string; type: string; data: unknown }[] = [];
    const service = new MessageService(
        {
            message: {
                findMany: async () => [],
                count: async () => 0,
                create: async ({ data }) => ({
                    id: 8,
                    content: data.content,
                    sender_id: data.sender_id,
                    receiver_id: null,
                    created_at: new Date("2026-01-01T00:00:00Z"),
                    sender: { id: data.sender_id, username: "editor" },
                    receiver: null,
                }),
            },
            user: { findUnique: async ({ where }) => ({ id: where.id }) },
        },
        (room, type, data) => {
            broadcasts.push({ room, type, data });
        },
    );

    await service.createMessage(12, { content: "Announcement" });

    assert.deepEqual(broadcasts, [
        {
            room: "staff",
            type: "message",
            data: {
                id: 8,
                content: "Announcement",
                senderId: 12,
                receiverId: null,
                createdAt: "2026-01-01T00:00:00.000Z",
                sender: { id: 12, username: "editor" },
                receiver: null,
            },
        },
    ]);
});

test("message creation rejects an unknown recipient", async () => {
    const service = new MessageService({
        message: {
            findMany: async () => [],
            count: async () => 0,
            create: async () => {
                throw new Error("Message should not be created");
            },
        },
        user: { findUnique: async () => null },
    });

    await assert.rejects(
        service.createMessage(12, { content: "Private message", receiverId: 99 }),
        (error: unknown) =>
            error instanceof MessageServiceError &&
            error.status === 404 &&
            error.code === "USER_NOT_FOUND",
    );
});

test("log retrieval treats all rows as public without a stored flag and paginates", async () => {
    let query: object | undefined;
    const service = new LogService({
        log: {
            create: async ({ data }) => ({
                id: 1,
                type: data.type,
                category: data.category ?? LogCategory.SURVIVOR,
                message: data.message,
                user_id: data.user_id ?? null,
                created_at: new Date("2026-01-01T00:00:00Z"),
            }),
            findMany: async (args) => {
                query = args;
                return [
                    {
                        id: 3,
                        type: "INFO",
                        category: LogCategory.SURVIVOR,
                        message: "System started",
                        user_id: null,
                        created_at: new Date("2026-01-01T00:00:00Z"),
                    },
                ];
            },
            count: async () => 7,
        },
    });

    const result = await service.getLogs({ offset: 2, limit: 1 });

    assert.deepEqual(result, {
        logs: [
            {
                id: 3,
                type: "INFO",
                category: LogCategory.SURVIVOR,
                message: "System started",
                userId: null,
                createdAt: new Date("2026-01-01T00:00:00Z"),
            },
        ],
        total: 7,
    });
    assert.ok(query);
    assert.equal("where" in query, false);
    assert.deepEqual(
        { skip: (query as { skip: number }).skip, take: (query as { take: number }).take },
        { skip: 2, take: 1 },
    );
    assert.ok("select" in query);
    const selection = query.select;
    assert.ok(selection && typeof selection === "object");
    assert.equal("public" in selection, false);
});

test("message retrieval paginates results with total count", async () => {
    let query: object | undefined;
    const service = new MessageService({
        message: {
            findMany: async (args) => {
                query = args;
                return [];
            },
            count: async () => 12,
            create: async () => {
                throw new Error("Should not create");
            },
        },
        user: { findUnique: async () => null },
    });

    const result = await service.getMessages({ offset: 5, limit: 10 });

    assert.deepEqual(result, { messages: [], total: 12 });
    assert.deepEqual(
        { skip: (query as { skip: number }).skip, take: (query as { take: number }).take },
        { skip: 5, take: 10 },
    );
});
