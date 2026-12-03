import { Router } from "express";
import { z } from "zod";
import { AuthController, type AuthControllerServices } from "../controllers/AuthController.ts";
import { CartController, type CartControllerServices } from "../controllers/CartController.ts";
import { requireAuthenticated } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validateBody.ts";

export interface ApiServices extends AuthControllerServices, CartControllerServices {}

const registerBody = z
    .object({
        username: z.string().trim().min(1).max(255),
        email: z
            .string()
            .trim()
            .email()
            .transform((email) => email.toLowerCase()),
        password: z.string().min(8),
        promoCodeId: z.number().int().positive().optional(),
    })
    .strict();

const addCartItemBody = z
    .object({
        productId: z.number().int().positive().max(2_147_483_647),
        quantity: z.number().int().positive().max(2_147_483_647),
    })
    .strict();

const updateCartItemBody = z
    .object({
        quantity: z.number().int().positive().max(2_147_483_647),
    })
    .strict();

const loginBody = z
    .object({
        email: z
            .string()
            .trim()
            .email()
            .transform((email) => email.toLowerCase()),
        password: z.string().min(1),
    })
    .strict();

export class API {
    readonly router: ReturnType<typeof Router>;

    constructor(services: ApiServices = {}) {
        const router = Router();
        const auth = new AuthController(services);
        const cart = new CartController(services.cart);

        router.get("/health", (_req, res) => {
            res.status(200).json({ data: { status: "ok" } });
        });

        router.post("/auth/register", validateBody(registerBody), auth.register);
        router.post("/auth/login", validateBody(loginBody), auth.login);
        router.post("/auth/logout", auth.logout);
        router.get("/auth/me", requireAuthenticated, auth.currentUser);

        router.get("/cart", requireAuthenticated, cart.get);
        router.post(
            "/cart/items",
            requireAuthenticated,
            validateBody(addCartItemBody),
            cart.addItem,
        );
        router.patch(
            "/cart/items/:productId",
            requireAuthenticated,
            validateBody(updateCartItemBody),
            cart.updateItem,
        );
        router.delete("/cart/items/:productId", requireAuthenticated, cart.removeItem);

        router.get("/test/protected", requireAuthenticated, (_req, res) => {
            res.status(200).json({ data: { message: "Authenticated" } });
        });

        router.post(
            "/test/validation",
            validateBody(z.object({ username: z.string().trim().min(1) })),
            (req, res) => {
                res.status(200).json({ data: req.body });
            },
        );

        this.router = router;
    }
}

export function createApiRouter(services: ApiServices = {}): ReturnType<typeof Router> {
    return new API(services).router;
}

export const apiRouter = new API().router;
