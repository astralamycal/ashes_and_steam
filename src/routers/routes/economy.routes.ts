import type { Router } from "express";
import { requireRole } from "../../middlewares/auth.ts";
import { createCopperValueSchema } from "../../shared/schemas/copperValue.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { CopperValueController } from "../../controllers/economy/CopperValueController.ts";

// Cours du cuivre, publié par les éditeurs et les admins.
export function registerEconomyRoutes(
    router: Router,
    { copperValues }: { copperValues: CopperValueController },
): void {
    router.get("/copper-values", copperValues.list);
    router.get("/copper-values/latest", copperValues.latest);
    router.post(
        "/copper-values",
        requireRole("Editor", "Admin"),
        validateBody(createCopperValueSchema),
        copperValues.create,
    );
}
