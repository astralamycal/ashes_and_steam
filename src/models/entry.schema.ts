import { z } from "zod";
import { EntryPeriod } from "../../generated/prisma/enums.ts";

export const shiftNoteSchema = z
    .object({
        notes: z.string().trim().min(1).max(2000),
        date: z.iso.date(),
        period: z.enum(EntryPeriod),
        eventId: z.number().int().positive(),
    })
    .strict();

export type ShiftNoteInput = z.infer<typeof shiftNoteSchema>;
