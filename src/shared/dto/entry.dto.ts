export type ShiftDto = "MATIN" | "SOIR";

export interface EntryEventDto {
    id: number;
    title: string;
}

export interface EntryDto {
    id: number;
    eventId: number | null;
    userId: number;
    notes: string;
    date: string;
    shift: ShiftDto;
    event: EntryEventDto | null;
}

export interface ExportEntryDto {
    id: number;
    eventId: number | null;
    notes: string;
    date: string;
    shift: ShiftDto;
}
