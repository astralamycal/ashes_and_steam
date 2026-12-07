import { z } from "zod";

export const airAlertSchema = z
    .object({
        active: z.boolean().optional(),
        level: z.number().min(0).max(100).optional(),
    })
    .strict()
    .refine((data) => data.active !== undefined || data.level !== undefined, {
        message: "At least one of active or level must be provided",
    });

export type AirAlertInput = z.infer<typeof airAlertSchema>;
