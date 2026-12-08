import { z } from "zod";
import { decimalAmountSchema } from "./common.schema.ts";

export const createCopperValueSchema = z
    .object({
        value: decimalAmountSchema.refine((value) => value !== "0.00", {
            message: "Copper value must be greater than 0.00",
        }),
    })
    .strict();

export type CreateCopperValueInput = z.infer<typeof createCopperValueSchema>;
