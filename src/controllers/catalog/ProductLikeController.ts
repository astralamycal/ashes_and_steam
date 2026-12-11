import type { Request, RequestHandler } from "express";
import { toProductLikeDto } from "../../mappers/catalog.mapper.ts";
import { ApiError } from "../../middlewares/errors.ts";
import {
    ProductLikeService,
    type ProductLikeServiceContract,
} from "../../services/catalog/ProductLikeService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class ProductLikeController {
    private service?: ProductLikeServiceContract;

    constructor(service?: ProductLikeServiceContract) {
        this.service = service;
    }

    like: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().likeProduct(
                parseIdParam(req.params.productId, "Product ID"),
                this.userId(req),
            );
            res.status(200).json({ data: toProductLikeDto(result) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    unlike: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().unlikeProduct(
                parseIdParam(req.params.productId, "Product ID"),
                this.userId(req),
            );
            res.status(200).json({ data: toProductLikeDto(result) });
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

    private getService(): ProductLikeServiceContract {
        this.service ??= new ProductLikeService();
        return this.service;
    }
}
