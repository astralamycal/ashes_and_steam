import { z } from "zod";

export const copperValueQuerySchema = z
    .object({
        days: z.coerce.number().int().positive().max(3_650).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(50),
        offset: z.coerce.number().int().min(0).default(0),
    })
    .strict();

export const createCopperValueSchema = z
    .object({
        value: z.number().positive().max(99_999_999.99).multipleOf(0.01),
    })
    .strict();

export type CreateCopperValueInput = z.infer<typeof createCopperValueSchema>;
