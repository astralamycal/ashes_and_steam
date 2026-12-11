import type { Request, RequestHandler } from "express";
import { ApiError } from "../../middlewares/errors.ts";
import type { StripeCheckoutInput } from "../../shared/schemas/stripe.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { StripeService } from "../../services/checkout/StripeService.ts";
import type { StripeServiceContract } from "../../services/checkout/stripe.types.ts";
import { mapServiceError } from "../requestHelpers.ts";

type RawBodyRequest = Request & { body: Buffer };

export class StripeController {
    private service?: StripeServiceContract;

    constructor(service?: StripeServiceContract) {
        this.service = service;
    }

    createCheckout: ValidatedBodyHandler<StripeCheckoutInput> = async (req, res, next) => {
        try {
            const session = await this.getService().createCheckoutSession(
                this.userId(req),
                req.body,
            );
            res.status(201).json({ data: session });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    webhook: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().handleWebhook(
                (req as RawBodyRequest).body,
                req.headers["stripe-signature"],
            );
            res.status(200).json({ data: result });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): StripeServiceContract {
        this.service ??= new StripeService();
        return this.service;
    }
}
