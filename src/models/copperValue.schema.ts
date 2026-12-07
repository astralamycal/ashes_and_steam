import { z } from "zod";

export const createCopperValueSchema = z
    .object({
        value: z.number().positive().max(99_999_999.99).multipleOf(0.01),
    })
    .strict();

export type CreateCopperValueInput = z.infer<typeof createCopperValueSchema>;
