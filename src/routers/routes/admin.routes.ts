import type { Router } from "express";
import { requireRole } from "../../middlewares/auth.ts";
import {
    createAdminUserSchema,
    updateAdminUserSchema,
} from "../../shared/schemas/adminUser.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { AdminUserController } from "../../controllers/admin/AdminUserController.ts";
import type { AdminTransactionController } from "../../controllers/admin/AdminTransactionController.ts";

// Gestion des habitants et suivi des commandes par les admins.
export function registerAdminRoutes(
    router: Router,
    {
        adminUsers,
        adminTransactions,
    }: { adminUsers: AdminUserController; adminTransactions: AdminTransactionController },
): void {
    router.get("/admin/users", requireRole("Admin"), adminUsers.list);
    router.get("/admin/users/:userId", requireRole("Admin"), adminUsers.get);
    router.post(
        "/admin/users",
        requireRole("Admin"),
        validateBody(createAdminUserSchema),
        adminUsers.create,
    );
    router.patch(
        "/admin/users/:userId",
        requireRole("Admin"),
        validateBody(updateAdminUserSchema),
        adminUsers.update,
    );
    router.delete("/admin/users/:userId", requireRole("Admin"), adminUsers.delete);

    router.get("/admin/transactions", requireRole("Admin"), adminTransactions.list);
    // Avant « :transactionId », qui prendrait « stats » pour un identifiant.
    router.get("/admin/transactions/stats", requireRole("Admin"), adminTransactions.stats);
    router.get("/admin/transactions/:transactionId", requireRole("Admin"), adminTransactions.get);
}
