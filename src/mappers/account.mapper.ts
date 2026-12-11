import type {
    EntryDto,
    ExportEntryDto,
    ExportLogDto,
    ExportMessageDto,
    LikedProductDto,
    MeProfileDto,
    OrderDto,
    ReceivedMessageDto,
    UserVoteDto,
} from "../shared/dto/index.ts";
import type { MeProfile } from "../services/account/MeService.ts";

export function toMeProfileDto(profile: MeProfile): MeProfileDto {
    return {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        role: profile.role,
        wallet: profile.wallet,
        twoFactorEnabled: profile.twoFactorEnabled,
    };
}

export function toExportEntryDto(entry: {
    id: number;
    eventId: number | null;
    notes: string;
    date: Date;
    shift: EntryDto["shift"];
}): ExportEntryDto {
    return {
        id: entry.id,
        eventId: entry.eventId,
        notes: entry.notes,
        date: entry.date.toISOString(),
        shift: entry.shift,
    };
}

export function toExportOrderDto(order: {
    id: number;
    total_price: { toFixed(decimalPlaces?: number): string };
    discountAmount: { toFixed(decimalPlaces?: number): string };
    status: OrderDto["status"];
    date: Date;
    products: {
        product_id: number;
        quantity: number;
        unitPrice: { toFixed(decimalPlaces?: number): string };
        product: { name: string };
    }[];
}): OrderDto {
    return {
        id: order.id,
        totalPrice: order.total_price.toFixed(2),
        discountAmount: order.discountAmount.toFixed(2),
        status: order.status,
        date: order.date.toISOString(),
        products: order.products.map((item) => ({
            productId: item.product_id,
            name: item.product.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toFixed(2),
        })),
    };
}

export function toUserVoteDto(vote: { id: number; decree_id: number; vote: boolean }): UserVoteDto {
    return { id: vote.id, decreeId: vote.decree_id, vote: vote.vote };
}

export function toLikedProductDto(product: LikedProductDto): LikedProductDto {
    return { productId: product.productId, name: product.name };
}

export function toExportMessageDto(message: {
    id: number;
    receiver_id: number | null;
    content: string;
    created_at: Date;
}): ExportMessageDto {
    return {
        id: message.id,
        receiverId: message.receiver_id,
        content: message.content,
        createdAt: message.created_at.toISOString(),
    };
}

export function toReceivedMessageDto(message: {
    id: number;
    sender_id: number;
    content: string;
    created_at: Date;
}): ReceivedMessageDto {
    return {
        id: message.id,
        senderId: message.sender_id,
        content: message.content,
        createdAt: message.created_at.toISOString(),
    };
}

export function toExportLogDto(log: {
    id: number;
    type: ExportLogDto["type"];
    message: string;
    created_at: Date;
}): ExportLogDto {
    return {
        id: log.id,
        type: log.type,
        message: log.message,
        createdAt: log.created_at.toISOString(),
    };
}
