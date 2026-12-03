import { z } from "zod";

export const createCategorySchema = z
    .object({
        name: z.string().trim().min(1).max(255),
    })
    .strict();

export const updateCategorySchema = createCategorySchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
