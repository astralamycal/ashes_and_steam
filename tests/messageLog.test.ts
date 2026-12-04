import assert from "node:assert/strict";
import { test } from "node:test";
import { LogService } from "../src/services/LogService.ts";
import { MessageService, MessageServiceError } from "../src/services/MessageService.ts";

test("message creation uses the supplied session user as sender", async () => {
    let savedMessage:
        { content: string; sender_id: number; receiver_id: number | null } | undefined;
    const service = new MessageService({
        message: {
            findMany: async () => [],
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

test("message creation rejects an unknown recipient", async () => {
    const service = new MessageService({
        message: {
            findMany: async () => [],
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

test("log retrieval treats all rows as public without a stored flag", async () => {
    let query: object | undefined;
    const service = new LogService({
        log: {
            create: async ({ data }) => ({
                id: 1,
                type: data.type,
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
                        message: "System started",
                        user_id: null,
                        created_at: new Date("2026-01-01T00:00:00Z"),
                    },
                ];
            },
        },
    });

    const logs = await service.getLogs();

    assert.deepEqual(logs, [
        {
            id: 3,
            type: "INFO",
            message: "System started",
            userId: null,
            createdAt: new Date("2026-01-01T00:00:00Z"),
        },
    ]);
    assert.ok(query);
    assert.equal("where" in query, false);
    assert.ok("select" in query);
    const selection = query.select;
    assert.ok(selection && typeof selection === "object");
    assert.equal("public" in selection, false);
});
