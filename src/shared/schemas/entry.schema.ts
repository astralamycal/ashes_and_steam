import { z } from "zod";
import { Shift } from "../../../generated/prisma/enums.ts";

export const shiftNoteSchema = z
    .object({
        notes: z.string().trim().min(1).max(2000),
        date: z.iso.date(),
        shift: z.enum(Shift),
        eventId: z.number().int().positive().optional(),
    })
    .strict();

export const updateShiftNoteSchema = z
    .object({
        notes: z.string().trim().min(1).max(2000).optional(),
        date: z.iso.date().optional(),
        shift: z.enum(Shift).optional(),
        eventId: z.number().int().positive().nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type ShiftNoteInput = z.infer<typeof shiftNoteSchema>;
export type UpdateShiftNoteInput = z.infer<typeof updateShiftNoteSchema>;
