import type { Request, RequestHandler } from "express";
import { ApiError } from "../../middlewares/errors.ts";
import type {
    CreateProductInput,
    UpdateProductInput,
} from "../../shared/schemas/product.schema.ts";
import { toProductDto, toProductPriceHistoryDto } from "../../mappers/catalog.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { ProductService } from "../../services/catalog/ProductService.ts";
import type { ProductServiceContract } from "../../services/catalog/product.types.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class ProductController {
    private service?: ProductServiceContract;

    constructor(service?: ProductServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const products = await this.getService().listProducts();
            res.status(200).json({ data: products.map(toProductDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    listLiked: RequestHandler = async (req, res, next) => {
        try {
            const products = await this.getService().listLikedProducts(this.userId(req));
            res.status(200).json({ data: products.map(toProductDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const productId = parseIdParam(req.params.productId, "Product ID");
            const product = await this.getService().getProduct(productId, {
                countView: this.countViewOnce(req, productId),
            });
            res.status(200).json({ data: toProductDto(product) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    priceHistory: RequestHandler = async (req, res, next) => {
        try {
            const history = await this.getService().getProductPriceHistory(
                parseIdParam(req.params.productId, "Product ID"),
            );
            res.status(200).json({ data: history.map(toProductPriceHistoryDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateProductInput> = async (req, res, next) => {
        try {
            const product = await this.getService().createProduct(req.body);
            res.status(201).json({ data: toProductDto(product) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateProductInput> = async (req, res, next) => {
        try {
            const product = await this.getService().updateProduct(
                parseIdParam(req.params.productId, "Product ID"),
                req.body,
                req.session.user?.role ?? "User",
            );
            res.status(200).json({ data: toProductDto(product) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const product = await this.getService().deleteProduct(
                parseIdParam(req.params.productId, "Product ID"),
            );
            res.status(200).json({ data: toProductDto(product) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): ProductServiceContract {
        this.service ??= new ProductService();
        return this.service;
    }

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private countViewOnce(req: Request, productId: number): boolean {
        if (!req.session.user) {
            return false;
        }
        const viewed = req.session.viewedProducts ?? [];
        if (viewed.includes(productId)) {
            return false;
        }
        req.session.viewedProducts = [...viewed, productId];
        return true;
    }
}
