import type { Request, RequestHandler } from "express";
import { ApiError } from "../../middlewares/errors.ts";
import type {
    CreatePromoCodeInput,
    UpdatePromoCodeInput,
    ValidatePromoCodeInput,
} from "../../shared/schemas/promoCode.schema.ts";
import { toPromoCodeDto, toValidatedPromoCodeDto } from "../../mappers/checkout.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import {
    PromoCodeService,
    type PromoCodeServiceContract,
} from "../../services/checkout/PromoCodeService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class PromoCodeController {
    private service?: PromoCodeServiceContract;

    constructor(service?: PromoCodeServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const promoCodes = await this.getService().listPromoCodes();
            res.status(200).json({ data: promoCodes.map(toPromoCodeDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreatePromoCodeInput> = async (req, res, next) => {
        try {
            const promoCode = await this.getService().createPromoCode(req.body);
            res.status(201).json({ data: toPromoCodeDto(promoCode) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdatePromoCodeInput> = async (req, res, next) => {
        try {
            const promoCode = await this.getService().updatePromoCode(
                parseIdParam(req.params.promoCodeId, "Promo code ID"),
                req.body,
            );
            res.status(200).json({ data: toPromoCodeDto(promoCode) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    validate: ValidatedBodyHandler<ValidatePromoCodeInput> = async (req, res, next) => {
        try {
            const result = await this.getService().validatePromoCode(
                req.body.code,
                this.userId(req),
            );
            res.status(200).json({ data: toValidatedPromoCodeDto(result) });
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
