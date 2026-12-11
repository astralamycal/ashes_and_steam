import type {
    AirStatusDto,
    DecreeDto,
    EntryDto,
    EventDto,
    LogDto,
    MessageDto,
    VoteSummaryDto,
} from "../shared/dto/index.ts";
import type { AirServiceContract } from "../services/colony/AirService.ts";
import type { DecreeServiceContract } from "../services/colony/DecreeService.ts";
import type { EntryServiceContract } from "../services/colony/EntryService.ts";
import type { EventServiceContract } from "../services/colony/EventService.ts";
import type { LogEntry } from "../services/colony/LogService.ts";
import type { MessageServiceContract } from "../services/colony/MessageService.ts";
import type { VoteSummary } from "../services/colony/VoteService.ts";

type EventRecord = Awaited<ReturnType<EventServiceContract["listEvents"]>>[number];

type EntryRecord = Awaited<ReturnType<EntryServiceContract["listEntries"]>>[number];

type DecreeRecord = Awaited<ReturnType<DecreeServiceContract["listDecrees"]>>[number];

type MessageRecord = Awaited<ReturnType<MessageServiceContract["getMessages"]>>["messages"][number];

export function toLogDto(log: LogEntry): LogDto {
    return {
        id: log.id,
        type: log.type,
        category: log.category,
        message: log.message,
        userId: log.userId,
        createdAt: log.createdAt.toISOString(),
    };
}

export function toEventDto(event: EventRecord): EventDto {
    return {
        id: event.id,
        title: event.title,
        type: event.type,
        date: event.date.toISOString(),
    };
}

export function toEntryDto(entry: EntryRecord): EntryDto {
    return {
        id: entry.id,
        eventId: entry.eventId,
        userId: entry.userId,
        notes: entry.notes,
        date: entry.date.toISOString(),
        shift: entry.shift,
        event: entry.event === null ? null : { id: entry.event.id, title: entry.event.title },
    };
}

export function toDecreeDto(decree: DecreeRecord): DecreeDto {
    return {
        id: decree.id,
        title: decree.title,
        description: decree.description,
        creatorId: decree.creator_id,
        expiration: decree.expiration.toISOString(),
        open: decree.open,
        creator: { id: decree.creator.id, username: decree.creator.username },
    };
}

export function toMessageDto(message: MessageRecord): MessageDto {
    return {
        id: message.id,
        content: message.content,
        senderId: message.sender_id,
        receiverId: message.receiver_id,
        createdAt: message.created_at.toISOString(),
        sender: { id: message.sender.id, username: message.sender.username },
        receiver:
            message.receiver === null
                ? null
                : { id: message.receiver.id, username: message.receiver.username },
    };
}

export function toAirStatusDto(status: ReturnType<AirServiceContract["getStatus"]>): AirStatusDto {
    return {
        level: status.level,
        threshold: status.threshold,
        alert: status.alert,
        manualAlert: status.manualAlert,
        updatedAt: status.updatedAt.toISOString(),
    };
}

export function toVoteSummaryDto(summary: VoteSummary): VoteSummaryDto {
    return {
        decreeId: summary.decreeId,
        yes: summary.yes,
        no: summary.no,
        total: summary.total,
    };
}
