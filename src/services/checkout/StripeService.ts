import Stripe from "stripe";
import type { StripeCheckoutInput } from "../../shared/schemas/stripe.schema.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { fromCents, prepareCartCheckout, toCents } from "./checkoutHelpers.ts";
import { allowedOrigin, resolveRedirectUrl } from "./stripeRedirects.ts";
import type {
    StripeCheckoutSessionResult,
    StripeClientContract,
    StripeServiceContract,
} from "./stripe.types.ts";
import { handleStripeEvent } from "./stripeWebhook.ts";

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
        const origin = allowedOrigin();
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

                const availableCopper = user.wallet ? toCents(user.wallet.toFixed(2)) : 0n;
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

        const successUrl = resolveRedirectUrl(
            input.successUrl,
            `${origin}/orders/${prepared.transactionId}/confirmed?payment=stripe`,
            origin,
        );
        const cancelUrl = resolveRedirectUrl(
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

        await handleStripeEvent(this.db, event);

        return { received: true };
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
