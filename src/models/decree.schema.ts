import { z } from "zod";

export const createDecreeSchema = z
    .object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(2000),
        expiration: z.iso.datetime().refine((value) => new Date(value) > new Date(), {
            message: "Expiration must be in the future",
        }),
    })
    .strict();

export const updateDecreeStatusSchema = z
    .object({
        open: z.boolean(),
    })
    .strict();

export type CreateDecreeInput = z.infer<typeof createDecreeSchema>;
export type UpdateDecreeStatusInput = z.infer<typeof updateDecreeStatusSchema>;
