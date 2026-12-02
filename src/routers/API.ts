import { Router } from "express";
import { z } from "zod";
import { AuthController, type AuthControllerServices } from "../controllers/AuthController.ts";
import { requireAuthenticated } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validateBody.ts";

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

export function createApiRouter(services: AuthControllerServices = {}) {
    const router = Router();
    const auth = new AuthController(services);

    router.get("/health", (_req, res) => {
        res.status(200).json({ data: { status: "ok" } });
    });

    router.post("/auth/register", validateBody(registerBody), auth.register);
    router.post("/auth/login", validateBody(loginBody), auth.login);
    router.post("/auth/logout", auth.logout);
    router.get("/auth/me", requireAuthenticated, auth.currentUser);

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

    return router;
}

export const apiRouter = createApiRouter();
export const API = apiRouter;
