import { z } from "zod";

export const emailSchema = z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase());

export const paginationQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
