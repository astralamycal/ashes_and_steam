import { z } from "zod";
import { Shift } from "../../generated/prisma/enums.ts";

export const shiftNoteSchema = z
    .object({
        notes: z.string().trim().min(1).max(2000),
        date: z.iso.date(),
        shift: z.enum(Shift),
        eventId: z.number().int().positive().optional(),
    })
    .strict();

export type ShiftNoteInput = z.infer<typeof shiftNoteSchema>;
