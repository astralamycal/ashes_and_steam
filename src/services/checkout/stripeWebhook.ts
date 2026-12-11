import type Stripe from "stripe";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import type { getPrismaClient } from "../../utils/PrismaClient.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { reserveProductStock } from "./checkoutHelpers.ts";
import { logEvent } from "../colony/LogService.ts";
import { signalPriceChange } from "../economy/pricing.ts";

type CheckoutDatabase = ReturnType<typeof getPrismaClient>;

// Suite donnée à chaque événement Stripe : seul un paiement confirmé débite le portefeuille.
export async function handleStripeEvent(db: CheckoutDatabase, event: Stripe.Event): Promise<void> {
    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            if (session.payment_status === "paid") {
                await fulfillCheckoutSession(db, session.id);
            }
            break;
        }
        case "checkout.session.expired": {
            const session = event.data.object as Stripe.Checkout.Session;
            await failPendingSession(db, session.id);
            break;
        }
        case "checkout.session.async_payment_failed": {
            const session = event.data.object as Stripe.Checkout.Session;
            await failPendingSession(db, session.id);
            break;
        }
        case "checkout.session.async_payment_succeeded": {
            const session = event.data.object as Stripe.Checkout.Session;
            await fulfillCheckoutSession(db, session.id);
            break;
        }
        case "payment_intent.payment_failed": {
            const intent = event.data.object as Stripe.PaymentIntent;
            const txId = Number(intent.metadata?.transactionId);
            if (Number.isInteger(txId) && txId > 0) {
                await db.transaction.updateMany({
                    where: { id: txId, status: "PENDING" },
                    data: { status: "FAILED" },
                });
            }
            break;
        }
        default:
            break;
    }
}

async function fulfillCheckoutSession(db: CheckoutDatabase, sessionId: string): Promise<void> {
    const existing = await db.transaction.findUnique({
        where: { stripeSessionId: sessionId },
        select: {
            id: true,
            user_id: true,
            total_price: true,
            status: true,
            products: {
                select: {
                    product_id: true,
                    quantity: true,
                    product: { select: { name: true } },
                },
            },
        },
    });
    if (!existing || existing.status !== "PENDING") {
        return;
    }

    try {
        const completed = await db.$transaction(
            async (transaction) => {
                const claimed = await transaction.transaction.updateMany({
                    where: { id: existing.id, status: "PENDING" },
                    data: { status: "PAID" },
                });
                if (claimed.count !== 1) {
                    return false;
                }

                const amount = existing.total_price.toFixed(2);
                const walletUpdate = await transaction.user.updateMany({
                    where: { id: existing.user_id, wallet: { gte: amount } },
                    data: { wallet: { decrement: amount } },
                });
                if (walletUpdate.count !== 1) {
                    throw new ApiServiceError(
                        409,
                        "INSUFFICIENT_FUNDS",
                        "Wallet balance is insufficient",
                    );
                }

                await reserveProductStock(
                    transaction,
                    existing.products.map((item) => ({
                        productId: item.product_id,
                        name: item.product.name,
                        quantity: item.quantity,
                    })),
                );

                const cart = await transaction.cart.findUnique({
                    where: { user_id: existing.user_id },
                    select: { id: true },
                });
                if (cart) {
                    await transaction.cartProducts.deleteMany({
                        where: { cart_id: cart.id },
                    });
                }
                return true;
            },
            { isolationLevel: "Serializable" },
        );

        if (!completed) {
            return;
        }
        await logEvent(Type.INFO, "Stripe purchase completed", LogCategory.MARKET, {
            userId: existing.user_id,
        });
        await signalPriceChange(existing.products.map((item) => item.product_id));
    } catch (error) {
        if (
            error instanceof ApiServiceError &&
            (error.code === "INSUFFICIENT_STOCK" || error.code === "INSUFFICIENT_FUNDS")
        ) {
            await db.transaction.updateMany({
                where: { id: existing.id, status: "PENDING" },
                data: { status: "FAILED" },
            });
            await logEvent(
                Type.ERROR,
                "Stripe purchase could not be completed",
                LogCategory.MARKET,
                { userId: existing.user_id },
            );
            return;
        }
        throw error;
    }
}

async function failPendingSession(db: CheckoutDatabase, sessionId: string): Promise<void> {
    await db.transaction.updateMany({
        where: { stripeSessionId: sessionId, status: "PENDING" },
        data: { status: "FAILED" },
    });
}
