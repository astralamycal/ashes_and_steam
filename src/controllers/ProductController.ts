import type { Request, RequestHandler } from "express";
import { ApiError } from "../middlewares/errors.ts";
import type { CreateProductInput, UpdateProductInput } from "../models/product.schema.ts";
import { ProductService, type ProductServiceContract } from "../services/ProductService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class ProductController {
    private service?: ProductServiceContract;

    constructor(service?: ProductServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listProducts() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    listLiked: RequestHandler = async (req, res, next) => {
        try {
            res.status(200).json({
                data: await this.getService().listLikedProducts(this.userId(req)),
            });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const product = await this.getService().getProduct(
                parseIdParam(req.params.productId, "Product ID"),
            );
            res.status(200).json({ data: product });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    priceHistory: RequestHandler = async (req, res, next) => {
        try {
            const history = await this.getService().getProductPriceHistory(
                parseIdParam(req.params.productId, "Product ID"),
            );
            res.status(200).json({ data: history });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const product = await this.getService().createProduct(req.body as CreateProductInput);
            res.status(201).json({ data: product });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: RequestHandler = async (req, res, next) => {
        try {
            const product = await this.getService().updateProduct(
                parseIdParam(req.params.productId, "Product ID"),
                req.body as UpdateProductInput,
                req.session.user?.role ?? "User",
            );
            res.status(200).json({ data: product });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const product = await this.getService().deleteProduct(
                parseIdParam(req.params.productId, "Product ID"),
            );
            res.status(200).json({ data: product });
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
}
