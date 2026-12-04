import { Prisma } from "../../generated/prisma/client.ts";
import type { ShiftNoteInput, UpdateShiftNoteInput } from "../models/entry.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const entrySelect = {
    id: true,
    eventId: true,
    userId: true,
    notes: true,
    date: true,
    shift: true,
    event: { select: { id: true, title: true } },
} as const;

type EntryRecord = Prisma.EntryGetPayload<{ select: typeof entrySelect }>;

interface EntryDatabase {
    entry: {
        findMany(args: {
            where: { userId: number };
            orderBy: { date: "desc" };
            select: typeof entrySelect;
        }): Promise<EntryRecord[]>;
        findFirst(args: {
            where: { id: number; userId: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
        create(args: {
            data: {
                userId: number;
                eventId?: number;
                notes: string;
                date: Date;
                shift: ShiftNoteInput["shift"];
            };
            select: typeof entrySelect;
        }): Promise<EntryRecord>;
        update(args: {
            where: { id: number };
            data: {
                eventId?: number | null;
                notes?: string;
                date?: Date;
                shift?: ShiftNoteInput["shift"];
            };
            select: typeof entrySelect;
        }): Promise<EntryRecord>;
        delete(args: { where: { id: number }; select: typeof entrySelect }): Promise<EntryRecord>;
    };
    event: {
        findUnique(args: {
            where: { id: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
    };
}

export interface EntryServiceContract {
    listEntries(userId: number): Promise<EntryRecord[]>;
    createEntry(userId: number, input: ShiftNoteInput): Promise<EntryRecord>;
    updateEntry(id: number, userId: number, input: UpdateShiftNoteInput): Promise<EntryRecord>;
    deleteEntry(id: number, userId: number): Promise<EntryRecord>;
}

export class EntryService implements EntryServiceContract {
    constructor(private readonly db: EntryDatabase = getPrismaClient()) {}

    listEntries(userId: number): Promise<EntryRecord[]> {
        return this.db.entry.findMany({
            where: { userId },
            orderBy: { date: "desc" },
            select: entrySelect,
        });
    }

    async createEntry(userId: number, input: ShiftNoteInput): Promise<EntryRecord> {
        if (input.event_id !== undefined) {
            await this.requireEvent(input.event_id);
        }
        try {
            return await this.db.entry.create({
                data: {
                    userId,
                    notes: input.notes,
                    date: this.toDate(input.date),
                    shift: input.shift,
                    ...(input.event_id === undefined ? {} : { eventId: input.event_id }),
                },
                select: entrySelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async updateEntry(
        id: number,
        userId: number,
        input: UpdateShiftNoteInput,
    ): Promise<EntryRecord> {
        await this.requireOwnedEntry(id, userId);
        if (input.event_id !== undefined && input.event_id !== null) {
            await this.requireEvent(input.event_id);
        }
        const { event_id, date, ...data } = input;
        try {
            return await this.db.entry.update({
                where: { id },
                data: {
                    ...data,
                    ...(event_id === undefined ? {} : { eventId: event_id }),
                    ...(date === undefined ? {} : { date: this.toDate(date) }),
                },
                select: entrySelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async deleteEntry(id: number, userId: number): Promise<EntryRecord> {
        await this.requireOwnedEntry(id, userId);
        try {
            return await this.db.entry.delete({ where: { id }, select: entrySelect });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    private async requireOwnedEntry(id: number, userId: number): Promise<void> {
        const entry = await this.db.entry.findFirst({
            where: { id, userId },
            select: { id: true },
        });
        if (!entry) {
            throw new ApiServiceError(404, "ENTRY_NOT_FOUND", "Entry does not exist");
        }
    }

    private async requireEvent(id: number): Promise<void> {
        const event = await this.db.event.findUnique({ where: { id }, select: { id: true } });
        if (!event) {
            throw new ApiServiceError(404, "EVENT_NOT_FOUND", "Event does not exist");
        }
    }

    private toDate(value: string): Date {
        return new Date(`${value}T00:00:00.000Z`);
    }

    private mapDatabaseError(error: unknown): unknown {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002") {
                return new ApiServiceError(
                    409,
                    "SHIFT_ALREADY_REGISTERED",
                    "An entry already exists for this date and shift",
                );
            }
            if (error.code === "P2025") {
                return new ApiServiceError(404, "ENTRY_NOT_FOUND", "Entry does not exist");
            }
        }
        return error;
    }
}
