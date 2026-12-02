import { z } from "zod";

const email = z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase());

export const registerSchema = z
    .object({
        username: z.string().trim().min(1).max(255),
        email,
        password: z.string().min(8),
        promoCodeId: z.number().int().positive().optional(),
    })
    .strict();

export const loginSchema = z
    .object({
        email,
        password: z.string().min(1),
    })
    .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
