import type {
    AdminOrderDto,
    CartDto,
    OrderDto,
    PromoCodeDto,
    ValidatedPromoCodeDto,
} from "../shared/dto/index.ts";
import type { AdminTransactionServiceContract } from "../services/admin/AdminTransactionService.ts";
import type { CartSummary } from "../services/checkout/cart.types.ts";
import type { PromoCodeServiceContract } from "../services/checkout/PromoCodeService.ts";
import type { Purchase } from "../services/checkout/TransactionService.ts";
import { toPublicUser } from "./user.mapper.ts";

type PromoCodeRecord = Awaited<ReturnType<PromoCodeServiceContract["listPromoCodes"]>>[number];

type ValidatedPromoCodeRecord = Awaited<ReturnType<PromoCodeServiceContract["validatePromoCode"]>>;

type AdminTransactionRecord = Awaited<
    ReturnType<AdminTransactionServiceContract["getTransaction"]>
>;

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
