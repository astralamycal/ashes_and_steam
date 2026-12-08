import { z } from "zod";

export const emailSchema = z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase());

export const decimalAmountSchema = z
    .string()
    .regex(
        /^(?:0|[1-9]\d*)\.\d{2}$/,
        'Amount must be a decimal string with two decimals (e.g. "12.50")',
    )
    .refine((value) => {
        const [whole, cents] = value.split(".");
        return BigInt(whole) * 100n + BigInt(cents) <= 9_999_999_999n;
    }, "Amount must not exceed 99999999.99");

export const paginationQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
