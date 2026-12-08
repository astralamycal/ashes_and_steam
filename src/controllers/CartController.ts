import type { Request, RequestHandler } from "express";
import { z } from "zod";
import { toCartDto } from "../mappers/toDto.ts";
import type { AddCartItemInput, UpdateCartItemInput } from "../shared/schemas/cart.schema.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import {
    CartService,
    CartServiceError,
    type CartServiceContract,
} from "../services/CartService.ts";
import { ApiError } from "../middlewares/errors.ts";

const productIdSchema = z.coerce.number().int().positive().max(2_147_483_647);

export interface CartControllerServices {
    cart?: CartServiceContract;
}

export class CartController {
    private cart?: CartServiceContract;

    constructor(cart?: CartServiceContract) {
        this.cart = cart;
    }

    get: RequestHandler = async (req, res, next) => {
        try {
            const cart = await this.getService().getCart(this.userId(req));
            res.status(200).json({ data: toCartDto(cart) });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    addItem: ValidatedBodyHandler<AddCartItemInput> = async (req, res, next) => {
        try {
            const { productId, quantity } = req.body;
            const cart = await this.getService().addItem(this.userId(req), productId, quantity);
            res.status(200).json({ data: toCartDto(cart) });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    updateItem: ValidatedBodyHandler<UpdateCartItemInput> = async (req, res, next) => {
        try {
            const { quantity } = req.body;
            const cart = await this.getService().updateItem(
                this.userId(req),
                this.productId(req),
                quantity,
            );
            res.status(200).json({ data: toCartDto(cart) });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    removeItem: RequestHandler = async (req, res, next) => {
        try {
            const cart = await this.getService().removeItem(this.userId(req), this.productId(req));
            res.status(200).json({ data: toCartDto(cart) });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): CartServiceContract {
        this.cart ??= new CartService();
        return this.cart;
    }

    private productId(req: Request): number {
        const result = productIdSchema.safeParse(req.params.productId);
        if (!result.success) {
            throw new ApiError(400, "VALIDATION_ERROR", "Product ID must be a positive integer");
        }
        return result.data;
    }

    private mapError(error: unknown): unknown {
        if (error instanceof CartServiceError) {
            return new ApiError(error.status, error.code, error.message);
        }
        return error;
    }
}
