import type {
    AirStatusDto,
    AdminOrderDto,
    AdminUserDto,
    AuthenticatedUserDto,
    CartDto,
    CategoryDto,
    CopperValueDto,
    DecreeDto,
    EntryDto,
    EventDto,
    ExportEntryDto,
    ExportLogDto,
    ExportMessageDto,
    LikedProductDto,
    LogDto,
    MeProfileDto,
    MessageDto,
    OrderDto,
    ProductDto,
    ProductLikeDto,
    ProductPriceHistoryDto,
    PromoCodeDto,
    PublicUser,
    ReceivedMessageDto,
    UserRole,
    ValidatedPromoCodeDto,
    UserVoteDto,
    VoteSummaryDto,
} from "../shared/dto/index.ts";
import type { AdminTransactionServiceContract } from "../services/AdminTransactionService.ts";
import type { AdminUserServiceContract } from "../services/AdminUserService.ts";
import type { AirServiceContract } from "../services/AirService.ts";
import type { CartSummary } from "../services/CartService.ts";
import type { CategoryServiceContract } from "../services/CategoryService.ts";
import type { CopperValueServiceContract } from "../services/CopperValueService.ts";
import type { DecreeServiceContract } from "../services/DecreeService.ts";
import type { EntryServiceContract } from "../services/EntryService.ts";
import type { EventServiceContract } from "../services/EventService.ts";
import type { LogEntry } from "../services/LogService.ts";
import type { MeProfile } from "../services/MeService.ts";
import type { MessageServiceContract } from "../services/MessageService.ts";
import type { ProductLikeState } from "../services/ProductLikeService.ts";
import type { ProductServiceContract } from "../services/ProductService.ts";
import type { PromoCodeServiceContract } from "../services/PromoCodeService.ts";
import type { Purchase } from "../services/TransactionService.ts";
import type { VoteSummary } from "../services/VoteService.ts";

type ProductRecord = Awaited<ReturnType<ProductServiceContract["listProducts"]>>[number];
type PriceHistoryEntry = Awaited<
    ReturnType<ProductServiceContract["getProductPriceHistory"]>
>[number];
type CategoryRecord = Awaited<ReturnType<CategoryServiceContract["listCategories"]>>[number];
type EventRecord = Awaited<ReturnType<EventServiceContract["listEvents"]>>[number];
type EntryRecord = Awaited<ReturnType<EntryServiceContract["listEntries"]>>[number];
type DecreeRecord = Awaited<ReturnType<DecreeServiceContract["listDecrees"]>>[number];
type MessageRecord = Awaited<ReturnType<MessageServiceContract["getMessages"]>>["messages"][number];
type PromoCodeRecord = Awaited<ReturnType<PromoCodeServiceContract["listPromoCodes"]>>[number];
type ValidatedPromoCodeRecord = Awaited<ReturnType<PromoCodeServiceContract["validatePromoCode"]>>;
type AdminUserRecord = Awaited<ReturnType<AdminUserServiceContract["getUser"]>>;
type AdminTransactionRecord = Awaited<
    ReturnType<AdminTransactionServiceContract["getTransaction"]>
>;

export function toPublicUser(user: { id: number; username?: string; role: UserRole }): PublicUser {
    return {
        id: user.id,
        ...(user.username === undefined ? {} : { username: user.username }),
        role: user.role,
    };
}

export function toAuthenticatedUserDto(user: {
    id: number;
    username: string;
    email: string;
    role: UserRole;
}): AuthenticatedUserDto {
    return {
        ...toPublicUser(user),
        username: user.username,
        email: user.email,
    };
}

export function toAdminUserDto(user: AdminUserRecord): AdminUserDto {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        wallet: user.wallet?.toFixed(2) ?? null,
    };
}

export function toCategoryDto(category: CategoryRecord): CategoryDto {
    return { id: category.id, name: category.name };
}

export function toProductDto(product: ProductRecord): ProductDto {
    return {
        id: product.id,
        name: product.name,
        description: product.description,
        categoryId: product.category_id,
        category: toCategoryDto(product.category),
        unitPrice: product.unit_price.toFixed(2),
        stock: product.stock,
        imageUrl: product.image_url,
        likeCount: product.like,
        viewCount: product.vue,
    };
}

export function toProductPriceHistoryDto(entry: PriceHistoryEntry): ProductPriceHistoryDto {
    return {
        id: entry.id,
        price: entry.price,
        createdAt: entry.createdAt.toISOString(),
    };
}

export function toProductLikeDto(state: ProductLikeState): ProductLikeDto {
    return {
        productId: state.productId,
        likes: state.likes,
        liked: state.liked,
    };
}

export function toCartDto(cart: CartSummary): CartDto {
    return {
        items: cart.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            imageUrl: item.imageUrl,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
        })),
        total: cart.total,
    };
}

export function toOrderDto(order: Purchase): OrderDto {
    return {
        id: order.id,
        totalPrice: order.totalPrice,
        discountAmount: order.discountAmount,
        status: order.status,
        date: order.date.toISOString(),
        products: order.products.map((item) => ({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
        })),
    };
}

export function toAdminOrderDto(order: AdminTransactionRecord): AdminOrderDto {
    return {
        ...toOrderDto(order),
        user: toPublicUser(order.user),
    };
}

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

export function toPromoCodeDto(promoCode: PromoCodeRecord): PromoCodeDto {
    return {
        id: promoCode.id,
        code: promoCode.code,
        discount: promoCode.discount.toFixed(2),
        expiration: promoCode.expiration.toISOString(),
        active: promoCode.active,
    };
}

export function toValidatedPromoCodeDto(
    promoCode: ValidatedPromoCodeRecord,
): ValidatedPromoCodeDto {
    return {
        id: promoCode.id,
        code: promoCode.code,
        discount: promoCode.discount,
        expiration: promoCode.expiration.toISOString(),
    };
}

export function toCopperValueDto(
    value: Awaited<ReturnType<CopperValueServiceContract["listValues"]>>["values"][number],
): CopperValueDto {
    return {
        id: value.id,
        value: value.value,
        trend: value.trend,
        date: value.date.toISOString(),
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
