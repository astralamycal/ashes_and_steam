import { z } from "zod";
import { EventType } from "../../../generated/prisma/enums.ts";

export const createEventSchema = z
    .object({
        title: z.string().trim().min(1).max(255),
        type: z.enum(EventType),
        date: z.iso.datetime(),
    })
    .strict();

export const updateEventSchema = createEventSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
