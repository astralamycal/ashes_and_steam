import { z } from "zod";

export const stripeCheckoutSchema = z
    .object({
        promoCode: z
            .string()
            .trim()
            .min(1)
            .max(255)
            .transform((value) => value.toUpperCase())
            .optional(),
        successUrl: z.url().optional(),
        cancelUrl: z.url().optional(),
    })
    .strict();

export type StripeCheckoutInput = z.infer<typeof stripeCheckoutSchema>;
