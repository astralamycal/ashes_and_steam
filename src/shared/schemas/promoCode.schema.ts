import { z } from "zod";
import { decimalAmountSchema } from "./common.schema.ts";

const discountSchema = decimalAmountSchema;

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
