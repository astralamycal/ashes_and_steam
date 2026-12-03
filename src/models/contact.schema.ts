import { z } from "zod";
import { emailSchema } from "./common.schema.ts";

export const contactSchema = z
    .object({
        name: z.string().trim().min(1).max(100),
        email: emailSchema,
        message: z.string().trim().min(10).max(5000),
    })
    .strict();

export type ContactInput = z.infer<typeof contactSchema>;
