import type { RequestHandler, Router } from "express";
import { requireAuthenticated } from "../../middlewares/auth.ts";
import { deleteMeSchema, updateMeSchema } from "../../shared/schemas/me.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { MeController } from "../../controllers/account/MeController.ts";

// Profil de l'habitant connecté : lecture, modification, export RGPD, suppression.
export function registerAccountRoutes(
    router: Router,
    { me }: { me: MeController },
    userWriteDuringAlert: RequestHandler,
): void {
    router.get("/me", requireAuthenticated, me.get);
    router.post("/me/2fa", requireAuthenticated, userWriteDuringAlert, me.sendCode);
    router.patch(
        "/me",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(updateMeSchema),
        me.update,
    );
    router.get("/me/export", requireAuthenticated, me.exportData);
    router.delete(
        "/me",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(deleteMeSchema),
        me.remove,
    );
}
