import assert from "node:assert/strict";
import { test } from "node:test";
import { Shift } from "../generated/prisma/enums.ts";
import { shiftNoteSchema } from "../src/models/entry.schema.ts";

test("shift note schema accepts event_id and rejects eventId", () => {
    const input = {
        notes: "Prepare supplies",
        date: "2026-12-03",
        shift: Shift.MATIN,
        event_id: 1,
    };

    assert.deepEqual(shiftNoteSchema.parse(input), input);
    assert.equal(
        shiftNoteSchema.safeParse({
            notes: input.notes,
            date: input.date,
            shift: input.shift,
            eventId: input.event_id,
        }).success,
        false,
    );
});
