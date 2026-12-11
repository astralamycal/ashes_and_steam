import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import { StripeService } from "../src/services/checkout/StripeService.ts";

test("StripeService creates a PENDING transaction and completes it idempotently on webhook", async () => {
    const previousWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";

    let txStatus: "PENDING" | "PAID" | "FAILED" | "CANCELED" = "PENDING";
    let savedSessionId: string | undefined;
    let stock = 5;
    let wallet = new Prisma.Decimal("100.00");
    let cartCleared = false;
    let webhookEvent: {
        type: string;
        data: { object: { id: string; payment_status?: string } };
    } = {
        type: "checkout.session.completed",
        data: { object: { id: "cs_test_42", payment_status: "paid" } },
    };

    const txClient = {
        cart: {
            findUnique: async () => ({
                id: 10,
                products: [
                    {
                        product_id: 1,
                        quantity: 2,
                        product: {
                            id: 1,
                            name: "Gas mask",
                            unit_price: new Prisma.Decimal("15.00"),
                            stock,
                        },
                    },
                ],
            }),
        },
        cartProducts: {
            deleteMany: async () => {
                cartCleared = true;
                return { count: 1 };
            },
        },
        user: {
            findUnique: async () => ({ wallet, promo_code_id: null, authorized_code: [] }),
            updateMany: async ({
                where,
                data,
            }: {
                where: { wallet: { gte: string } };
                data: { wallet: { decrement: string } };
            }) => {
                if (wallet.lessThan(where.wallet.gte)) return { count: 0 };
                wallet = wallet.minus(data.wallet.decrement);
                return { count: 1 };
            },
        },
        promoCode: { findUnique: async () => null },
        product: {
            updateMany: async ({ data }: { data: { stock: { decrement: number } } }) => {
                stock -= data.stock.decrement;
                return { count: 1 };
            },
        },
        transaction: {
            create: async () => ({ id: 42 }),
            findUnique: async () => ({
                id: 42,
                user_id: 7,
                total_price: new Prisma.Decimal("30.00"),
                status: txStatus,
                products: [{ product_id: 1, quantity: 2, product: { name: "Gas mask" } }],
            }),
            update: async ({ data }: { data: { status?: "PAID"; stripeSessionId?: string } }) => {
                if (data.status) txStatus = data.status;
                if (data.stripeSessionId) savedSessionId = data.stripeSessionId;
                return {};
            },
            updateMany: async ({
                where,
                data,
            }: {
                where: { id?: number; stripeSessionId?: string; status: "PENDING" };
                data: { status: "PAID" | "FAILED" };
            }) => {
                if (
                    (where.id !== undefined && where.id !== 42) ||
                    (where.stripeSessionId !== undefined &&
                        where.stripeSessionId !== savedSessionId) ||
                    txStatus !== where.status
                ) {
                    return { count: 0 };
                }
                txStatus = data.status;
                return { count: 1 };
            },
        },
    };

    const db = {
        ...txClient,
        $transaction: async <T>(cb: (client: typeof txClient) => Promise<T>) => cb(txClient),
    };

    const stripeMock = {
        checkout: {
            sessions: {
                create: async () => ({
                    id: "cs_test_42",
                    url: "https://checkout.stripe.com/c/pay/cs_test_42",
                }),
            },
        },
        webhooks: {
            constructEvent: (_raw: string | Buffer, signature: string | string[]) => {
                if (signature !== "valid_sig") {
                    throw new Error("Invalid signature");
                }
                return webhookEvent as never;
            },
        },
    };

    try {
        const service = new StripeService(db as never, stripeMock);
        const session = await service.createCheckoutSession(7, {});

        assert.deepEqual(session, {
            transactionId: 42,
            sessionId: "cs_test_42",
            url: "https://checkout.stripe.com/c/pay/cs_test_42",
        });
        assert.equal(savedSessionId, "cs_test_42");
        assert.equal(txStatus, "PENDING");

        await assert.rejects(
            service.handleWebhook(Buffer.from("{}"), "bad_sig"),
            (error: unknown) =>
                error instanceof ApiServiceError &&
                error.status === 400 &&
                error.code === "INVALID_STRIPE_SIGNATURE",
        );

        const webhookRes = await service.handleWebhook(Buffer.from("{}"), "valid_sig");
        assert.deepEqual(webhookRes, { received: true });
        assert.equal(txStatus, "PAID");
        assert.equal(wallet.toFixed(2), "70.00");
        assert.equal(stock, 3);
        assert.equal(cartCleared, true);

        // Second webhook delivery is idempotent and does not decrement stock again.
        await service.handleWebhook(Buffer.from("{}"), "valid_sig");
        assert.equal(stock, 3);
        assert.equal(wallet.toFixed(2), "70.00");

        txStatus = "PENDING";
        webhookEvent = {
            type: "checkout.session.expired",
            data: { object: { id: "cs_test_42" } },
        };
        await service.handleWebhook(Buffer.from("{}"), "valid_sig");
        assert.equal(txStatus, "FAILED");
        assert.equal(wallet.toFixed(2), "70.00");

        txStatus = "PENDING";
        webhookEvent = {
            type: "checkout.session.async_payment_failed",
            data: { object: { id: "cs_test_42" } },
        };
        await service.handleWebhook(Buffer.from("{}"), "valid_sig");
        assert.equal(txStatus, "FAILED");
        assert.equal(wallet.toFixed(2), "70.00");
    } finally {
        if (previousWebhookSecret === undefined) {
            delete process.env.STRIPE_WEBHOOK_SECRET;
        } else {
            process.env.STRIPE_WEBHOOK_SECRET = previousWebhookSecret;
        }
    }
});
