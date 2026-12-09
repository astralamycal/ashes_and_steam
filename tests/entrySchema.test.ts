import assert from "node:assert/strict";
import { test } from "node:test";
import { Shift } from "../generated/prisma/enums.ts";
import { shiftNoteSchema } from "../src/shared/schemas/entry.schema.ts";

test("shift note schema accepts eventId and rejects event_id", () => {
    const input = {
        notes: "Prepare supplies",
        date: "2026-12-03",
        shift: Shift.MATIN,
        eventId: 1,
    };

    assert.deepEqual(shiftNoteSchema.parse(input), input);
    assert.equal(
        shiftNoteSchema.safeParse({
            notes: input.notes,
            date: input.date,
            shift: input.shift,
            event_id: input.eventId,
        }).success,
        false,
    );
});
