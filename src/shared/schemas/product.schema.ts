import { z } from "zod";
import { decimalAmountSchema } from "./common.schema.ts";

const priceSchema = decimalAmountSchema;

export const createProductSchema = z
    .object({
        name: z.string().trim().min(1).max(100),
        description: z.string().trim().min(1).max(2000),
        categoryId: z.number().int().positive(),
        unitPrice: priceSchema,
        stock: z.number().int().nonnegative(),
        imageUrl: z.url(),
    })
    .strict();

export const updateProductSchema = createProductSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
