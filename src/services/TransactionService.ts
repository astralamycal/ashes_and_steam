import { Prisma } from "../../generated/prisma/client.ts";
import { Type } from "../../generated/prisma/enums.ts";
import type { CheckoutInput } from "../models/transaction.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { logEvent } from "./LogService.ts";

const transactionSelect = {
    id: true,
    total_price: true,
    discountAmount: true,
    status: true,
    date: true,
    products: {
        select: {
            product_id: true,
            quantity: true,
            unitPrice: true,
            product: { select: { name: true } },
        },
    },
} as const;

type TransactionRecord = Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>;
type CartRecord = {
    id: number;
    products: {
        product_id: number;
        quantity: number;
        product: { id: number; name: string; unit_price: Prisma.Decimal; stock: number };
    }[];
};

interface CheckoutOperations {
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
        }): Promise<CartRecord | null>;
    };
    cartProducts: {
        deleteMany(args: { where: { cart_id: number } }): Promise<{ count: number }>;
    };
    user: {
        findUnique(args: {
            where: { id: number };
            select: {
                wallet: true;
                promo_code_id: true;
                authorized_code: { select: { id: true } };
            };
        }): Promise<{
            wallet: Prisma.Decimal | null;
            promo_code_id: number | null;
            authorized_code: { id: number }[];
        } | null>;
        updateMany(args: {
            where: { id: number; wallet: { gte: string } };
            data: { wallet: { decrement: string } };
        }): Promise<{ count: number }>;
    };
    product: {
        updateMany(args: {
            where: { id: number; stock: { gte: number } };
            data: { stock: { decrement: number } };
        }): Promise<{ count: number }>;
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
        }): Promise<{
            id: number;
            discount: Prisma.Decimal;
            expiration: Date;
            active: boolean;
            authorized_users: { id: number }[];
        } | null>;
    };
    transaction: {
        findMany(args: {
            where: { user_id: number };
            orderBy: { date: "desc" };
            skip: number;
            take: number;
            select: typeof transactionSelect;
        }): Promise<TransactionRecord[]>;
        findUnique(args: {
            where: { id: number; user_id: number };
            select: typeof transactionSelect;
        }): Promise<TransactionRecord | null>;
        count(args: { where: { user_id: number } }): Promise<number>;
        create(args: {
            data: {
                user_id: number;
                total_price: string;
                discountAmount: string;
                promo_code_id: number | null;
                status: "PAID";
                products: {
                    create: {
                        product_id: number;
                        quantity: number;
                        unitPrice: string;
                    }[];
                };
            };
            select: typeof transactionSelect;
        }): Promise<TransactionRecord>;
    };
}

interface TransactionDatabase extends CheckoutOperations {
    $transaction<T>(
        callback: (transaction: CheckoutOperations) => Promise<T>,
        options: { isolationLevel: "Serializable" },
    ): Promise<T>;
}

export interface PurchaseLine {
    productId: number;
    name: string;
    quantity: number;
    unitPrice: string;
}

export interface Purchase {
    id: number;
    totalPrice: string;
    discountAmount: string;
    status: TransactionRecord["status"];
    date: Date;
    products: PurchaseLine[];
}

export interface TransactionServiceContract {
    listUserTransactions(
        userId: number,
        options: { offset: number; limit: number },
    ): Promise<{ transactions: Purchase[]; total: number }>;
    getUserTransaction(userId: number, transactionId: number): Promise<Purchase>;
    checkout(userId: number, input: CheckoutInput): Promise<Purchase>;
}

export class TransactionService implements TransactionServiceContract {
    constructor(private readonly db: TransactionDatabase = getPrismaClient()) {}

    async listUserTransactions(
        userId: number,
        options: { offset: number; limit: number },
    ): Promise<{ transactions: Purchase[]; total: number }> {
        const [records, total] = await Promise.all([
            this.db.transaction.findMany({
                where: { user_id: userId },
                orderBy: { date: "desc" },
                skip: options.offset,
                take: options.limit,
                select: transactionSelect,
            }),
            this.db.transaction.count({ where: { user_id: userId } }),
        ]);
        return { transactions: records.map((record) => this.toPurchase(record)), total };
    }

    async getUserTransaction(userId: number, transactionId: number): Promise<Purchase> {
        const record = await this.db.transaction.findUnique({
            where: { id: transactionId, user_id: userId },
            select: transactionSelect,
        });
        if (!record) {
            throw new ApiServiceError(404, "TRANSACTION_NOT_FOUND", "Transaction does not exist");
        }
        return this.toPurchase(record);
    }

    async checkout(userId: number, input: CheckoutInput): Promise<Purchase> {
        const purchase = await this.db.$transaction(
            async (transaction) => {
                const cart = await transaction.cart.findUnique({
                    where: { user_id: userId },
                    select: {
                        id: true,
                        products: {
                            select: {
                                product_id: true,
                                quantity: true,
                                product: {
                                    select: {
                                        id: true,
                                        name: true,
                                        unit_price: true,
                                        stock: true,
                                    },
                                },
                            },
                        },
                    },
                });
                if (!cart?.products.length) {
                    throw new ApiServiceError(409, "EMPTY_CART", "Cannot checkout an empty cart");
                }

                const user = await transaction.user.findUnique({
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

                const subtotal = cart.products.reduce(
                    (total, item) =>
                        total +
                        this.toCents(item.product.unit_price.toFixed(2)) * BigInt(item.quantity),
                    0n,
                );
                const promoCode = input.promoCode
                    ? await this.getValidPromoCode(transaction, input.promoCode, userId, user)
                    : null;
                const discount =
                    promoCode === null
                        ? 0n
                        : this.toCents(promoCode.discount.toFixed(2)) > subtotal
                          ? subtotal
                          : this.toCents(promoCode.discount.toFixed(2));
                const total = subtotal - discount;
                const wallet = user.wallet ? this.toCents(user.wallet.toFixed(2)) : 0n;

                if (wallet < total) {
                    throw new ApiServiceError(
                        409,
                        "INSUFFICIENT_FUNDS",
                        "Wallet balance is insufficient",
                    );
                }

                if (total > 0n) {
                    const walletUpdate = await transaction.user.updateMany({
                        where: { id: userId, wallet: { gte: this.fromCents(total) } },
                        data: { wallet: { decrement: this.fromCents(total) } },
                    });
                    if (walletUpdate.count !== 1) {
                        throw new ApiServiceError(
                            409,
                            "INSUFFICIENT_FUNDS",
                            "Wallet balance changed during checkout",
                        );
                    }
                }

                for (const item of cart.products) {
                    const stockUpdate = await transaction.product.updateMany({
                        where: {
                            id: item.product_id,
                            stock: { gte: item.quantity },
                        },
                        data: { stock: { decrement: item.quantity } },
                    });
                    if (stockUpdate.count !== 1) {
                        throw new ApiServiceError(
                            409,
                            "INSUFFICIENT_STOCK",
                            `Insufficient stock for ${item.product.name}`,
                        );
                    }
                }

                const record = await transaction.transaction.create({
                    data: {
                        user_id: userId,
                        total_price: this.fromCents(total),
                        discountAmount: this.fromCents(discount),
                        promo_code_id: promoCode?.id ?? null,
                        status: "PAID",
                        products: {
                            create: cart.products.map((item) => ({
                                product_id: item.product_id,
                                quantity: item.quantity,
                                unitPrice: item.product.unit_price.toFixed(2),
                            })),
                        },
                    },
                    select: transactionSelect,
                });
                await transaction.cartProducts.deleteMany({ where: { cart_id: cart.id } });
                return this.toPurchase(record);
            },
            { isolationLevel: "Serializable" },
        );
        await logEvent(Type.INFO, "Purchase completed", { userId });
        return purchase;
    }

    private async getValidPromoCode(
        transaction: CheckoutOperations,
        code: string,
        userId: number,
        user: { promo_code_id: number | null; authorized_code: { id: number }[] },
    ) {
        const promoCode = await transaction.promoCode.findUnique({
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
            throw new ApiServiceError(
                400,
                "INVALID_PROMO_CODE",
                "Promo code is invalid or expired",
            );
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

    private toPurchase(record: TransactionRecord): Purchase {
        return {
            id: record.id,
            totalPrice: record.total_price.toFixed(2),
            discountAmount: record.discountAmount.toFixed(2),
            status: record.status,
            date: record.date,
            products: record.products.map((item) => ({
                productId: item.product_id,
                name: item.product.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice.toFixed(2),
            })),
        };
    }

    private toCents(value: string): bigint {
        const match = /^(\d+)\.(\d{2})$/.exec(value);
        if (!match) {
            throw new Error(`Invalid monetary amount: ${value}`);
        }
        return BigInt(match[1]) * 100n + BigInt(match[2]);
    }

    private fromCents(cents: bigint): string {
        return `${cents / 100n}.${(cents % 100n).toString().padStart(2, "0")}`;
    }
}
