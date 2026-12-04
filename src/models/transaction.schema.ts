import { z } from "zod";

export const checkoutSchema = z
    .object({
        promoCode: z
            .string()
            .trim()
            .min(1)
            .max(255)
            .transform((value) => value.toUpperCase())
            .optional(),
    })
    .strict();

export type CheckoutInput = z.infer<typeof checkoutSchema>;
