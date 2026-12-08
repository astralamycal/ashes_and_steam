import type { CalendarEvent } from "./adminApi.ts";

export type Shift = "MATIN" | "SOIR";

export type ShiftNote = {
    id: number;
    eventId: number | null;
    userId: number;
    notes: string;
    date: string;
    shift: Shift;
    event: { id: number; title: string } | null;
};

export const shifts = { MATIN: "Quart du matin", SOIR: "Quart du soir" } as const;

export type LoadLevel = "calm" | "medium" | "busy";

export const loadLabels = {
    calm: "Jour calme",
    medium: "Jour moyen",
    busy: "Jour chargé",
} as const;

const pad = (value: number) => String(value).padStart(2, "0");

// Clé « AAAA-MM-JJ » du jour local.
export const dayKey = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Le serveur stocke la date d'une note à minuit UTC : on garde seulement le jour.
export const noteDay = (note: ShiftNote) => note.date.slice(0, 10);

// Parse « AAAA-MM-JJ » en jour local ; `fallback` si la valeur est absente ou invalide.
export function parseDay(value: string | null, fallback: Date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
    if (!match) return fallback;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return dayKey(date) === value ? date : fallback;
}

// Calme sous 2 événements, moyen à 2, chargé à partir de 3 (maquette).
export const loadLevel = (count: number): LoadLevel =>
    count >= 3 ? "busy" : count === 2 ? "medium" : "calm";

export function groupByDay(events: CalendarEvent[]) {
    const days = new Map<string, CalendarEvent[]>();
    for (const event of events) {
        const key = dayKey(new Date(event.date));
        days.set(key, [...(days.get(key) ?? []), event]);
    }
    return days;
}

// Jours affichés pour un mois, par semaines complètes commençant le lundi.
export function monthDays(year: number, month: number) {
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, index) => new Date(year, month, 1 - offset + index));
}

export const countLabel = (count: number) =>
    count === 0 ? "aucun événement" : `${count} événement${count > 1 ? "s" : ""}`;

export const longDay = (date: Date) =>
    date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// Annonce d'une case du calendrier, en toutes lettres.
export const dayLabel = (date: Date, count: number) => `${longDay(date)}, ${countLabel(count)}`;
