import Stripe from "stripe";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { StripeCheckoutInput } from "../shared/schemas/stripe.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { fromCents, prepareCartCheckout, reserveProductStock, toCents } from "./checkoutHelpers.ts";
import { logEvent } from "./LogService.ts";
import { signalPriceChange } from "./pricing.ts";

export interface StripeClientContract {
    checkout: {
        sessions: {
            create(params: Stripe.Checkout.SessionCreateParams): Promise<{
                id: string;
                url: string | null;
            }>;
        };
    };
    webhooks: {
        constructEvent(
            payload: string | Buffer,
            header: string | string[],
            secret: string,
        ): Stripe.Event;
    };
}

export interface StripeCheckoutSessionResult {
    transactionId: number;
    sessionId: string;
    url: string | null;
}

export interface StripeServiceContract {
    createCheckoutSession(
        userId: number,
        input: StripeCheckoutInput,
    ): Promise<StripeCheckoutSessionResult>;
    handleWebhook(
        rawBody: Buffer | undefined,
        signature: string | string[] | undefined,
    ): Promise<{ received: true }>;
}

export class StripeService implements StripeServiceContract {
    private stripeClient?: StripeClientContract;

    constructor(
        private readonly db = getPrismaClient(),
        stripe?: StripeClientContract,
    ) {
        this.stripeClient = stripe;
    }

    async createCheckoutSession(
        userId: number,
        input: StripeCheckoutInput,
    ): Promise<StripeCheckoutSessionResult> {
        const stripe = this.getStripeClient();
        const origin = this.allowedOrigin();
        const currency = (process.env.STRIPE_CURRENCY ?? "eur").toLowerCase();

        const prepared = await this.db.$transaction(
            async (transaction) => {
                const { cart, user, promoCode, discount, total } = await prepareCartCheckout(
                    transaction,
                    userId,
                    input.promoCode,
                );

                for (const item of cart.products) {
                    if (item.product.stock < item.quantity) {
                        throw new ApiServiceError(
                            409,
                            "INSUFFICIENT_STOCK",
                            `Insufficient stock for ${item.product.name}`,
                        );
                    }
                }

                if (total <= 0n) {
                    throw new ApiServiceError(
                        409,
                        "STRIPE_ZERO_TOTAL",
                        "Stripe checkout requires a positive total amount",
                    );
                }

                const availableCopper = user.wallet
                    ? toCents(user.wallet.toFixed(2))
                    : 0n;
                if (availableCopper < total) {
                    throw new ApiServiceError(
                        409,
                        "INSUFFICIENT_FUNDS",
                        "Wallet balance is insufficient",
                    );
                }

                const pending = await transaction.transaction.create({
                    data: {
                        user_id: userId,
                        total_price: fromCents(total),
                        discountAmount: fromCents(discount),
                        promo_code_id: promoCode?.id ?? null,
                        status: "PENDING",
                        products: {
                            create: cart.products.map((item) => ({
                                product_id: item.product_id,
                                quantity: item.quantity,
                                unitPrice: item.product.unit_price.toFixed(2),
                            })),
                        },
                    },
                    select: { id: true },
                });

                return {
                    transactionId: pending.id,
                    products: cart.products,
                    discount,
                    total,
                };
            },
            { isolationLevel: "Serializable" },
        );

        const successUrl = this.resolveRedirectUrl(
            input.successUrl,
            `${origin}/orders/${prepared.transactionId}/confirmed?payment=stripe`,
            origin,
        );
        const cancelUrl = this.resolveRedirectUrl(
            input.cancelUrl,
            `${origin}/checkout?canceled=true`,
            origin,
        );

        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
            prepared.discount === 0n
                ? prepared.products.map((item) => ({
                      price_data: {
                          currency,
                          product_data: { name: item.product.name },
                          unit_amount: Number(toCents(item.product.unit_price.toFixed(2))),
                      },
                      quantity: item.quantity,
                  }))
                : [
                      {
                          price_data: {
                              currency,
                              product_data: {
                                  name: `Ashes & Steam Order #${prepared.transactionId}`,
                              },
                              unit_amount: Number(prepared.total),
                          },
                          quantity: 1,
                      },
                  ];

        let session: { id: string; url: string | null };
        try {
            session = await stripe.checkout.sessions.create({
                mode: "payment",
                line_items: lineItems,
                success_url: successUrl,
                cancel_url: cancelUrl,
                client_reference_id: String(prepared.transactionId),
                metadata: {
                    transactionId: String(prepared.transactionId),
                    userId: String(userId),
                },
                payment_intent_data: {
                    metadata: {
                        transactionId: String(prepared.transactionId),
                        userId: String(userId),
                    },
                },
            });
        } catch (error) {
            await this.db.transaction
                .update({
                    where: { id: prepared.transactionId },
                    data: { status: "FAILED" },
                })
                .catch(() => undefined);
            throw error;
        }

        await this.db.transaction.update({
            where: { id: prepared.transactionId },
            data: { stripeSessionId: session.id },
        });

        return {
            transactionId: prepared.transactionId,
            sessionId: session.id,
            url: session.url,
        };
    }

    async handleWebhook(
        rawBody: Buffer | undefined,
        signature: string | string[] | undefined,
    ): Promise<{ received: true }> {
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
        if (!webhookSecret) {
            throw new ApiServiceError(
                500,
                "STRIPE_NOT_CONFIGURED",
                "Stripe webhook secret is not configured",
            );
        }
        if (!rawBody || !signature) {
            throw new ApiServiceError(
                400,
                "INVALID_STRIPE_SIGNATURE",
                "Missing Stripe webhook payload or signature",
            );
        }

        let event: Stripe.Event;
        try {
            event = this.getStripeClient().webhooks.constructEvent(
                rawBody,
                signature,
                webhookSecret,
            );
        } catch {
            throw new ApiServiceError(
                400,
                "INVALID_STRIPE_SIGNATURE",
                "Invalid Stripe webhook signature",
            );
        }

        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session;
                if (session.payment_status === "paid") {
                    await this.fulfillCheckoutSession(session.id);
                }
                break;
            }
            case "checkout.session.expired": {
                const session = event.data.object as Stripe.Checkout.Session;
                await this.updatePendingBySession(session.id);
                break;
            }
            case "checkout.session.async_payment_failed": {
                const session = event.data.object as Stripe.Checkout.Session;
                await this.updatePendingBySession(session.id);
                break;
            }
            case "checkout.session.async_payment_succeeded": {
                const session = event.data.object as Stripe.Checkout.Session;
                await this.fulfillCheckoutSession(session.id);
                break;
            }
            case "payment_intent.payment_failed": {
                const intent = event.data.object as Stripe.PaymentIntent;
                const txId = Number(intent.metadata?.transactionId);
                if (Number.isInteger(txId) && txId > 0) {
                    await this.db.transaction.updateMany({
                        where: { id: txId, status: "PENDING" },
                        data: { status: "FAILED" },
                    });
                }
                break;
            }
            default:
                break;
        }

        return { received: true };
    }

    private async fulfillCheckoutSession(sessionId: string): Promise<void> {
        const existing = await this.db.transaction.findUnique({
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
            const completed = await this.db.$transaction(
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
                await this.db.transaction.updateMany({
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

    private async updatePendingBySession(sessionId: string): Promise<void> {
        await this.db.transaction.updateMany({
            where: { stripeSessionId: sessionId, status: "PENDING" },
            data: { status: "FAILED" },
        });
    }

    private allowedOrigin(): string {
        const rawOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
        try {
            return new URL(rawOrigin).origin;
        } catch {
            return "http://localhost:5173";
        }
    }

    private resolveRedirectUrl(
        candidate: string | undefined,
        fallback: string,
        allowedOrigin: string,
    ): string {
        if (!candidate) {
            return fallback;
        }
        try {
            const parsed = new URL(candidate);
            if (parsed.origin !== allowedOrigin) {
                throw new ApiServiceError(
                    400,
                    "VALIDATION_ERROR",
                    "Redirect URL origin is not allowed",
                );
            }
            return parsed.toString();
        } catch (error) {
            if (error instanceof ApiServiceError) {
                throw error;
            }
            throw new ApiServiceError(400, "VALIDATION_ERROR", "Invalid redirect URL");
        }
    }

    private getStripeClient(): StripeClientContract {
        if (this.stripeClient) {
            return this.stripeClient;
        }
        const secretKey = process.env.STRIPE_SECRET_KEY;
        if (!secretKey) {
            throw new ApiServiceError(
                500,
                "STRIPE_NOT_CONFIGURED",
                "Stripe secret key is not configured",
            );
        }
        this.stripeClient = new Stripe(secretKey);
        return this.stripeClient;
    }
}
