import type { Request, RequestHandler } from "express";
import { ApiError } from "../middlewares/errors.ts";
import type {
    CreatePromoCodeInput,
    UpdatePromoCodeInput,
    ValidatePromoCodeInput,
} from "../models/promoCode.schema.ts";
import { PromoCodeService, type PromoCodeServiceContract } from "../services/PromoCodeService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class PromoCodeController {
    private service?: PromoCodeServiceContract;

    constructor(service?: PromoCodeServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listPromoCodes() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const promoCode = await this.getService().createPromoCode(
                req.body as CreatePromoCodeInput,
            );
            res.status(201).json({ data: promoCode });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: RequestHandler = async (req, res, next) => {
        try {
            const promoCode = await this.getService().updatePromoCode(
                parseIdParam(req.params.promoCodeId, "Promo code ID"),
                req.body as UpdatePromoCodeInput,
            );
            res.status(200).json({ data: promoCode });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    validate: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().validatePromoCode(
                (req.body as ValidatePromoCodeInput).code,
                this.userId(req),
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

    private getService(): PromoCodeServiceContract {
        this.service ??= new PromoCodeService();
        return this.service;
    }
}
