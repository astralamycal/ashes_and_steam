import { z } from "zod";

export const createMessageSchema = z
    .object({
        content: z.string().trim().min(1).max(5_000),
        receiverId: z.number().int().positive().max(2_147_483_647).nullable().optional(),
    })
    .strict();

export type CreateMessageInput = z.infer<typeof createMessageSchema>;
