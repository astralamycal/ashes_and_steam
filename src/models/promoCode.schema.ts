import { z } from "zod";

const discountSchema = z.number().nonnegative().max(99_999_999.99).multipleOf(0.01);

export const createPromoCodeSchema = z
    .object({
        code: z
            .string()
            .trim()
            .min(1)
            .max(255)
            .transform((value) => value.toUpperCase()),
        discount: discountSchema,
        expiration: z.iso.datetime(),
        active: z.boolean().optional(),
    })
    .strict();

export const updatePromoCodeSchema = createPromoCodeSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export const validatePromoCodeSchema = z
    .object({
        code: z
            .string()
            .trim()
            .min(1)
            .max(255)
            .transform((value) => value.toUpperCase()),
    })
    .strict();

export type CreatePromoCodeInput = z.infer<typeof createPromoCodeSchema>;
export type UpdatePromoCodeInput = z.infer<typeof updatePromoCodeSchema>;
export type ValidatePromoCodeInput = z.infer<typeof validatePromoCodeSchema>;
