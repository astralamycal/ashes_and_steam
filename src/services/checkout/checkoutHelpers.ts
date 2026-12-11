import { Prisma } from "../../../generated/prisma/client.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { alertPriceService } from "../economy/AlertPriceService.ts";

export interface CheckoutCartRecord {
    id: number;
    products: {
        product_id: number;
        quantity: number;
        product: { id: number; name: string; unit_price: Prisma.Decimal; stock: number };
    }[];
}

export interface CheckoutPromoRecord {
    id: number;
    discount: Prisma.Decimal;
    expiration: Date;
    active: boolean;
    authorized_users: { id: number }[];
}

export interface CheckoutUserRecord {
    wallet: Prisma.Decimal | null;
    promo_code_id: number | null;
    authorized_code: { id: number }[];
}

export interface SharedCheckoutOperations {
    cart: {
        findUnique(args: {
            where: { user_id: number };
            select: {
                id: true;
                products: {
                    select: {
                        product_id: true;
                        quantity: true;
                        product: {
                            select: { id: true; name: true; unit_price: true; stock: true };
                        };
                    };
                };
            };
        }): Promise<CheckoutCartRecord | null>;
    };
    user: {
        findUnique(args: {
            where: { id: number };
            select: {
                wallet: true;
                promo_code_id: true;
                authorized_code: { select: { id: true } };
            };
        }): Promise<CheckoutUserRecord | null>;
    };
    promoCode: {
        findUnique(args: {
            where: { code: string };
            select: {
                id: true;
                discount: true;
                expiration: true;
                active: true;
                authorized_users: { select: { id: true } };
            };
        }): Promise<CheckoutPromoRecord | null>;
    };
    product: {
        updateMany(args: {
            where: { id: number; stock: { gte: number } };
            data: { stock: { decrement: number } };
        }): Promise<{ count: number }>;
    };
}

export function toCents(value: string): bigint {
    const match = /^(\d+)\.(\d{2})$/.exec(value);
    if (!match) {
        throw new Error(`Invalid monetary amount: ${value}`);
    }
    return BigInt(match[1]) * 100n + BigInt(match[2]);
}

export function fromCents(cents: bigint): string {
    return `${cents / 100n}.${(cents % 100n).toString().padStart(2, "0")}`;
}

export async function prepareCartCheckout(
    operations: SharedCheckoutOperations,
    userId: number,
    promoCodeInput?: string,
) {
    const cart = await operations.cart.findUnique({
        where: { user_id: userId },
        select: {
            id: true,
            products: {
                select: {
                    product_id: true,
                    quantity: true,
                    product: {
                        select: { id: true, name: true, unit_price: true, stock: true },
                    },
                },
            },
        },
    });
    if (!cart?.products.length) {
        throw new ApiServiceError(409, "EMPTY_CART", "Cannot checkout an empty cart");
    }

    const user = await operations.user.findUnique({
        where: { id: userId },
        select: {
            wallet: true,
            promo_code_id: true,
            authorized_code: { select: { id: true } },
        },
    });
    if (!user) {
        throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
    }

    const pricedCart = {
        ...cart,
        products: cart.products.map((item) => ({
            ...item,
            product: {
                ...item.product,
                unit_price: new Prisma.Decimal(
                    alertPriceService.getEffectivePrice(item.product.id, item.product.unit_price),
                ),
            },
        })),
    };
    const subtotal = pricedCart.products.reduce(
        (total, item) =>
            total + toCents(item.product.unit_price.toFixed(2)) * BigInt(item.quantity),
        0n,
    );
    const promoCode = promoCodeInput
        ? await getValidPromoCode(operations, promoCodeInput, userId, user)
        : null;
    const discount =
        promoCode === null
            ? 0n
            : toCents(promoCode.discount.toFixed(2)) > subtotal
              ? subtotal
              : toCents(promoCode.discount.toFixed(2));

    return {
        cart: pricedCart,
        user,
        promoCode,
        subtotal,
        discount,
        total: subtotal - discount,
    };
}

export async function getValidPromoCode(
    operations: SharedCheckoutOperations,
    code: string,
    userId: number,
    user: { promo_code_id: number | null; authorized_code: { id: number }[] },
): Promise<CheckoutPromoRecord> {
    const promoCode = await operations.promoCode.findUnique({
        where: { code },
        select: {
            id: true,
            discount: true,
            expiration: true,
            active: true,
            authorized_users: { select: { id: true } },
        },
    });
    if (!promoCode || !promoCode.active || promoCode.expiration <= new Date()) {
        throw new ApiServiceError(400, "INVALID_PROMO_CODE", "Promo code is invalid or expired");
    }
    const authorized =
        promoCode.authorized_users.length === 0 ||
        promoCode.authorized_users.some(({ id }) => id === userId) ||
        user.authorized_code.some(({ id }) => id === promoCode.id) ||
        user.promo_code_id === promoCode.id;
    if (!authorized) {
        throw new ApiServiceError(
            403,
            "PROMO_CODE_NOT_AUTHORIZED",
            "User is not authorized to use this promo code",
        );
    }
    return promoCode;
}

export async function reserveProductStock(
    operations: SharedCheckoutOperations,
    items: { productId: number; name: string; quantity: number }[],
): Promise<void> {
    for (const item of items) {
        const stockUpdate = await operations.product.updateMany({
            where: {
                id: item.productId,
                stock: { gte: item.quantity },
            },
            data: { stock: { decrement: item.quantity } },
        });
        if (stockUpdate.count !== 1) {
            throw new ApiServiceError(
                409,
                "INSUFFICIENT_STOCK",
                `Insufficient stock for ${item.name}`,
            );
        }
    }
}
