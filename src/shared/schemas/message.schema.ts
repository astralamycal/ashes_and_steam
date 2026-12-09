import { z } from "zod";
import { paginationQuerySchema } from "./common.schema.ts";

export const listMessagesQuerySchema = paginationQuerySchema.extend({
    before: z.coerce.number().int().positive().max(2_147_483_647).optional(),
});

export const createMessageSchema = z
    .object({
        content: z.string().trim().min(1).max(5_000),
        receiverId: z.number().int().positive().max(2_147_483_647).nullable().optional(),
    })
    .strict();

export type CreateMessageInput = z.infer<typeof createMessageSchema>;
