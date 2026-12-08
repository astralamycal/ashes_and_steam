import { z } from "zod";
import { decimalAmountSchema } from "./common.schema.ts";

export const createCopperValueSchema = z
    .object({
        value: decimalAmountSchema.refine((value) => value !== "0.00", {
            message: "Copper value must be greater than 0.00",
        }),
    })
    .strict();

export const copperValueQuerySchema = z
    .object({
        days: z.coerce.number().int().positive().max(3_650).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(50),
        offset: z.coerce.number().int().min(0).default(0),
    })
    .strict();

export type CreateCopperValueInput = z.infer<typeof createCopperValueSchema>;
