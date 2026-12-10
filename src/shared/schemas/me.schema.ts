import { z } from "zod";
import { emailSchema } from "./common.schema.ts";

export const twoFactorCodeSchema = z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Verification code must be 6 digits");

export const updateMeSchema = z
    .object({
        username: z.string().trim().min(1).max(255).optional(),
        email: emailSchema.optional(),
        currentPassword: z.string().min(1).optional(),
        newPassword: z.string().min(8).optional(),
        code: twoFactorCodeSchema,
    })
    .strict()
    .refine(
        (data) =>
            data.username !== undefined ||
            data.email !== undefined ||
            data.newPassword !== undefined,
        { message: "At least one profile field must be provided" },
    )
    .refine((data) => data.newPassword === undefined || data.currentPassword !== undefined, {
        message: "Current password is required to set a new password",
        path: ["currentPassword"],
    });

export const deleteMeSchema = z
    .object({
        code: twoFactorCodeSchema,
    })
    .strict();

export const exportMeQuerySchema = z
    .object({
        code: twoFactorCodeSchema.optional(),
    })
    .strict();

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type DeleteMeInput = z.infer<typeof deleteMeSchema>;
