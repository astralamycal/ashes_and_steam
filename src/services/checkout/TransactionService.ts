import { Prisma } from "../../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import type { CheckoutInput } from "../../shared/schemas/transaction.schema.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import {
    fromCents,
    prepareCartCheckout,
    reserveProductStock,
    toCents,
    type SharedCheckoutOperations,
} from "./checkoutHelpers.ts";
import { alertPriceService } from "../economy/AlertPriceService.ts";
import { logEvent } from "../colony/LogService.ts";
import { signalPriceChange } from "../economy/pricing.ts";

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

interface CheckoutOperations extends SharedCheckoutOperations {
    cartProducts: {
        deleteMany(args: { where: { cart_id: number } }): Promise<{ count: number }>;
    };
    user: SharedCheckoutOperations["user"] & {
        updateMany(args: {
            where: { id: number; wallet: { gte: string } };
            data: { wallet: { decrement: string } };
        }): Promise<{ count: number }>;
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
                const { cart, user, promoCode, discount, total } = await prepareCartCheckout(
                    transaction,
                    userId,
                    input.promoCode,
                );
                const wallet = user.wallet ? toCents(user.wallet.toFixed(2)) : 0n;

                if (wallet < total) {
                    throw new ApiServiceError(
                        409,
                        "INSUFFICIENT_FUNDS",
                        "Wallet balance is insufficient",
                    );
                }

                if (total > 0n) {
                    const walletUpdate = await transaction.user.updateMany({
                        where: { id: userId, wallet: { gte: fromCents(total) } },
                        data: { wallet: { decrement: fromCents(total) } },
                    });
                    if (walletUpdate.count !== 1) {
                        throw new ApiServiceError(
                            409,
                            "INSUFFICIENT_FUNDS",
                            "Wallet balance changed during checkout",
                        );
                    }
                }

                await reserveProductStock(
                    transaction,
                    cart.products.map((item) => ({
                        productId: item.product_id,
                        name: item.product.name,
                        quantity: item.quantity,
                    })),
                );

                const record = await transaction.transaction.create({
                    data: {
                        user_id: userId,
                        total_price: fromCents(total),
                        discountAmount: fromCents(discount),
                        promo_code_id: promoCode?.id ?? null,
                        status: "PAID",
                        products: {
                            create: cart.products.map((item) => ({
                                product_id: item.product_id,
                                quantity: item.quantity,
                                unitPrice: alertPriceService.getEffectivePrice(
                                    item.product_id,
                                    item.product.unit_price,
                                ),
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
        await logEvent(Type.INFO, "Purchase completed", LogCategory.MARKET, { userId });
        await signalPriceChange(purchase.products.map((item) => item.productId));
        return purchase;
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
}
