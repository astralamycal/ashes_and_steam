import type { Request, RequestHandler } from "express";
import type { AddCartItemInput, UpdateCartItemInput } from "../../shared/schemas/cart.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { CartService } from "../../services/checkout/CartService.ts";
import type { CartServiceContract } from "../../services/checkout/cart.types.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { parseIdParam } from "../requestHelpers.ts";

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
            res.status(200).json({ data: cart });
        } catch (error) {
            next(error);
        }
    };

    addItem: ValidatedBodyHandler<AddCartItemInput> = async (req, res, next) => {
        try {
            const { productId, quantity } = req.body;
            const cart = await this.getService().addItem(this.userId(req), productId, quantity);
            res.status(200).json({ data: cart });
        } catch (error) {
            next(error);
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
            res.status(200).json({ data: cart });
        } catch (error) {
            next(error);
        }
    };

    removeItem: RequestHandler = async (req, res, next) => {
        try {
            const cart = await this.getService().removeItem(this.userId(req), this.productId(req));
            res.status(200).json({ data: cart });
        } catch (error) {
            next(error);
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
        return parseIdParam(req.params.productId, "Product ID");
    }
}
