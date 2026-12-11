import type { Router } from "express";
import { requireAuthenticated } from "../../middlewares/auth.ts";
import {
    loginRateLimit,
    registerRateLimit,
    resendRateLimit,
    verifyRateLimit,
} from "../../middlewares/rateLimit.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import {
    loginSchema,
    registerSchema,
    verifyTwoFactorSchema,
} from "../../shared/schemas/auth.schema.ts";
import type { AuthController } from "../../controllers/auth/AuthController.ts";

// Inscription, connexion en deux étapes et session.
export function registerAuthRoutes(router: Router, { auth }: { auth: AuthController }): void {
    router.post("/auth/register", registerRateLimit, validateBody(registerSchema), auth.register);
    router.post("/auth/login", loginRateLimit, validateBody(loginSchema), auth.login);
    router.post("/auth/verify", verifyRateLimit, validateBody(verifyTwoFactorSchema), auth.verify);
    router.post("/auth/resend", resendRateLimit, auth.resend);
    router.post("/auth/logout", auth.logout);
    router.get("/auth/me", requireAuthenticated, auth.currentUser);
}
