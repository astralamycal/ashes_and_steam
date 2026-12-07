import { z } from "zod";
import { Roles } from "../../generated/prisma/enums.ts";
import { emailSchema } from "./common.schema.ts";

const walletSchema = z.number().nonnegative().max(99_999_999.99).multipleOf(0.01);

export const createAdminUserSchema = z
    .object({
        username: z.string().trim().min(1).max(255),
        email: emailSchema,
        password: z.string().min(8),
        role: z.enum(Roles).optional(),
        wallet: walletSchema.optional(),
    })
    .strict();

export const updateAdminUserSchema = z
    .object({
        username: z.string().trim().min(1).max(255).optional(),
        email: emailSchema.optional(),
        password: z.string().min(8).optional(),
        role: z.enum(Roles).optional(),
        wallet: walletSchema.nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type CreateAdminUserInput = z.infer<typeof createAdminUserSchema>;
export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
