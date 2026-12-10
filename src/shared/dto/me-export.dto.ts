import type { MeProfileDto } from "./user.dto.ts";
import type { OrderDto } from "./order.dto.ts";
import type { ExportEntryDto } from "./entry.dto.ts";
import type { ExportMessageDto, ReceivedMessageDto } from "./message.dto.ts";
import type { UserVoteDto } from "./vote.dto.ts";

export interface LikedProductDto {
    productId: number;
    name: string;
}

export interface ExportLogDto {
    id: number;
    type: "INFO" | "WARNING" | "ERROR";
    message: string;
    createdAt: string;
}

export interface MeExportDto {
    exportedAt: string;
    profile: MeProfileDto;
    entries: ExportEntryDto[];
    transactions: OrderDto[];
    votes: UserVoteDto[];
    likedProducts: LikedProductDto[];
    messages: {
        sent: ExportMessageDto[];
        received: ReceivedMessageDto[];
    };
    logs: ExportLogDto[];
}
