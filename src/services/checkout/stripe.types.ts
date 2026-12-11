import type Stripe from "stripe";
import type { StripeCheckoutInput } from "../../shared/schemas/stripe.schema.ts";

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
