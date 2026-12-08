import { Prisma } from "../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { CreateEventInput, UpdateEventInput } from "../shared/schemas/event.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { logEvent } from "./LogService.ts";

const eventSelect = { id: true, title: true, type: true, date: true } as const;
type EventRecord = Prisma.EventGetPayload<{ select: typeof eventSelect }>;

interface EventDatabase {
    event: {
        findMany(args: {
            orderBy: { date: "asc" };
            select: typeof eventSelect;
        }): Promise<EventRecord[]>;
        create(args: {
            data: { title: string; type: CreateEventInput["type"]; date: Date };
            select: typeof eventSelect;
        }): Promise<EventRecord>;
        update(args: {
            where: { id: number };
            data: { title?: string; type?: UpdateEventInput["type"]; date?: Date };
            select: typeof eventSelect;
        }): Promise<EventRecord>;
        delete(args: { where: { id: number }; select: typeof eventSelect }): Promise<EventRecord>;
    };
}

export interface EventServiceContract {
    listEvents(): Promise<EventRecord[]>;
    createEvent(input: CreateEventInput): Promise<EventRecord>;
    updateEvent(id: number, input: UpdateEventInput): Promise<EventRecord>;
    deleteEvent(id: number): Promise<EventRecord>;
}

export class EventService implements EventServiceContract {
    constructor(private readonly db: EventDatabase = getPrismaClient()) {}

    listEvents(): Promise<EventRecord[]> {
        return this.db.event.findMany({ orderBy: { date: "asc" }, select: eventSelect });
    }

    async createEvent(input: CreateEventInput): Promise<EventRecord> {
        const event = await this.db.event.create({
            data: { ...input, date: new Date(input.date) },
            select: eventSelect,
        });
        await logEvent(Type.INFO, "Colony event created", LogCategory.EVENT);
        return event;
    }

    async updateEvent(id: number, input: UpdateEventInput): Promise<EventRecord> {
        const { date, ...data } = input;
        let event: EventRecord;
        try {
            event = await this.db.event.update({
                where: { id },
                data: { ...data, ...(date === undefined ? {} : { date: new Date(date) }) },
                select: eventSelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
        await logEvent(Type.INFO, "Colony event updated", LogCategory.EVENT);
        return event;
    }

    async deleteEvent(id: number): Promise<EventRecord> {
        let event: EventRecord;
        try {
            event = await this.db.event.delete({ where: { id }, select: eventSelect });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
        await logEvent(Type.INFO, "Colony event deleted", LogCategory.EVENT);
        return event;
    }

    private mapDatabaseError(error: unknown): unknown {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return new ApiServiceError(404, "EVENT_NOT_FOUND", "Event does not exist");
            }
            if (error.code === "P2003") {
                return new ApiServiceError(
                    409,
                    "EVENT_IN_USE",
                    "Event cannot be deleted while entries reference it",
                );
            }
        }
        return error;
    }
}
