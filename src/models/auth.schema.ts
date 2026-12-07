import { z } from "zod";
import { emailSchema as email } from "./common.schema.ts";

export const registerSchema = z
    .object({
        username: z.string().trim().min(1).max(255),
        email,
        password: z.string().min(8),
        promo_code_id: z.number().int().positive().optional(),
    })
    .strict();

export const loginSchema = z
    .object({
        email,
        password: z.string().min(1),
        remember: z.boolean().optional(),
    })
    .strict();

export const verifyTwoFactorSchema = z
    .object({
        code: z
            .string()
            .trim()
            .regex(/^\d{6}$/, "Verification code must be 6 digits"),
    })
    .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyTwoFactorInput = z.infer<typeof verifyTwoFactorSchema>;
