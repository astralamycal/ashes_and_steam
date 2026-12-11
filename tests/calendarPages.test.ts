import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { ApiClientError } from "../src/views/api/api.ts";
import {
    dayKey,
    dayLabel,
    groupByDay,
    loadLevel,
    monthDays,
    parseDay,
    type ShiftNote,
} from "../src/views/utils/calendar.ts";
import CalendarGrid from "../src/views/components/calendar/CalendarGrid.tsx";
import DayDetail from "../src/views/components/calendar/DayDetail.tsx";
import { noteErrorMessage, ShiftNoteForm } from "../src/views/pages/colony/ShiftNotePage.tsx";
import type { EventDto } from "../src/shared/dto/index.ts";

const event = (id: number, date: string): EventDto => ({
    id,
    title: `Événement ${id}`,
    type: "MAINTENANCE",
    date,
});

const note = (props: Partial<ShiftNote> = {}): ShiftNote => ({
    id: 1,
    eventId: null,
    userId: 1,
    notes: "Deux caisses d'eau en moins.",
    date: "2026-12-03T00:00:00.000Z",
    shift: "MATIN",
    event: null,
    ...props,
});

const render = (element: ReturnType<typeof createElement>) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, element));

test("a month starts on Monday and is made of whole weeks", () => {
    const days = monthDays(2026, 11);

    assert.equal(days.length % 7, 0);
    assert.equal(dayKey(days[0]), "2026-11-30");
    assert.equal(dayKey(days[days.length - 1]), "2027-01-03");
});

test("the load level follows the number of events", () => {
    assert.deepEqual([0, 1, 2, 3, 5].map(loadLevel), ["calm", "calm", "medium", "busy", "busy"]);
});

test("parseDay rejects invalid dates", () => {
    const fallback = new Date(2026, 0, 1);

    assert.equal(dayKey(parseDay("2026-12-03", fallback)), "2026-12-03");
    assert.equal(parseDay("2026-02-31", fallback), fallback);
    assert.equal(parseDay(null, fallback), fallback);
});

test("the grid announces each day in full and marks the selected one", () => {
    const events = groupByDay([
        event(1, new Date(2026, 11, 3, 8).toISOString()),
        event(2, new Date(2026, 11, 3, 14).toISOString()),
        event(3, new Date(2026, 11, 3, 21).toISOString()),
    ]);
    const html = render(
        createElement(CalendarGrid, {
            selected: new Date(2026, 11, 3),
            days: events,
            onSelect: () => {},
        }),
    );

    assert.match(html, /role="grid"/);
    assert.match(html, /aria-label="jeudi 3 décembre, 3 événements, jour chargé"/);
    assert.match(html, /aria-label="mercredi 2 décembre, aucun événement, jour calme"/);
    assert.equal(html.match(/tabindex="0"/g)?.length, 1);
    assert.equal(dayLabel(new Date(2026, 11, 3), 1), "jeudi 3 décembre, 1 événement");
});

test("the day detail shows both shifts to a connected user", () => {
    const html = render(
        createElement(DayDetail, {
            day: new Date(2026, 11, 3),
            events: [event(1, new Date(2026, 11, 3, 8).toISOString())],
            connected: true,
            notes: [note()],
            onDelete: () => {},
        }),
    );

    assert.match(html, /Événement 1/);
    assert.match(html, /Deux caisses d&#x27;eau en moins\./);
    assert.match(html, /href="\/rotation-calendar\/note\/1"/);
    assert.match(html, /Aucune note pour ce quart\./);
    assert.match(html, /href="\/rotation-calendar\/note\?date=2026-12-03&amp;shift=SOIR"/);
});

test("a guest sees the events but not the notes", () => {
    const html = render(
        createElement(DayDetail, {
            day: new Date(2026, 11, 3),
            events: [event(1, new Date(2026, 11, 3, 8).toISOString())],
            connected: false,
            onDelete: () => {},
        }),
    );

    assert.match(html, /Événement 1/);
    assert.match(html, /href="\/login"/);
    assert.doesNotMatch(html, /Quart du matin/);
});

test("the note form is prefilled and shows the error", () => {
    const html = render(
        createElement(ShiftNoteForm, {
            initial: { shift: "SOIR", date: "2026-12-03", notes: "Rien à signaler." },
            error: "Vous avez déjà une note pour ce quart ce jour-là.",
            onSubmit: () => {},
        }),
    );

    assert.match(html, /checked="" value="SOIR"/);
    assert.match(html, /value="2026-12-03"/);
    assert.match(html, /Rien à signaler\./);
    assert.match(html, /role="alert"/);
});

test("note errors are translated by code", () => {
    const conflict = new ApiClientError(409, "SHIFT_ALREADY_REGISTERED", "exists");

    assert.match(noteErrorMessage(conflict), /déjà une note/);
    assert.match(
        noteErrorMessage(new ApiClientError(404, "ENTRY_NOT_FOUND", "x")),
        /n'existe plus/,
    );
    assert.match(
        noteErrorMessage(new ApiClientError(401, "UNAUTHENTICATED", "x")),
        /Connectez-vous/,
    );
});
