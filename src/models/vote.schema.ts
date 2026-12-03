import { z } from "zod";

export const castVoteSchema = z
    .object({
        vote: z.boolean(),
    })
    .strict();

export type CastVoteInput = z.infer<typeof castVoteSchema>;
