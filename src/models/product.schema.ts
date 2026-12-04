import { z } from "zod";

// Prices are stored as NUMERIC(10, 2) in the database.
const priceSchema = z.number().nonnegative().max(99_999_999.99).multipleOf(0.01);

export const createProductSchema = z
    .object({
        name: z.string().trim().min(1).max(100),
        description: z.string().trim().min(1).max(2000),
        category_id: z.number().int().positive(),
        unit_price: priceSchema,
        stock: z.number().int().nonnegative(),
        image_url: z.url(),
    })
    .strict();

export const updateProductSchema = createProductSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
