import type { RequestHandler, Router } from "express";
import { requireAuthenticated, requireRole } from "../../middlewares/auth.ts";
import {
    createCategorySchema,
    updateCategorySchema,
} from "../../shared/schemas/category.schema.ts";
import { createProductSchema, updateProductSchema } from "../../shared/schemas/product.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { ProductController } from "../../controllers/catalog/ProductController.ts";
import type { ProductLikeController } from "../../controllers/catalog/ProductLikeController.ts";
import type { CategoryController } from "../../controllers/catalog/CategoryController.ts";

// Articles, likes et catégories (la gestion est réservée aux éditeurs et aux admins).
export function registerCatalogRoutes(
    router: Router,
    {
        products,
        productLikes,
        categories,
    }: {
        products: ProductController;
        productLikes: ProductLikeController;
        categories: CategoryController;
    },
    userWriteDuringAlert: RequestHandler,
): void {
    router.get("/products", products.list);
    router.get("/products/liked", requireAuthenticated, products.listLiked);
    router.get("/products/:productId/prices", products.priceHistory);
    router.get("/products/:productId", products.get);
    router.post(
        "/products",
        requireRole("Editor", "Admin"),
        validateBody(createProductSchema),
        products.create,
    );
    router.patch(
        "/products/:productId",
        requireRole("Editor", "Admin"),
        validateBody(updateProductSchema),
        products.update,
    );
    router.delete("/products/:productId", requireRole("Editor", "Admin"), products.delete);
    router.post(
        "/products/:productId/likes",
        requireAuthenticated,
        userWriteDuringAlert,
        productLikes.like,
    );
    router.delete(
        "/products/:productId/likes",
        requireAuthenticated,
        userWriteDuringAlert,
        productLikes.unlike,
    );

    router.get("/categories", categories.list);
    router.post(
        "/admin/categories",
        requireRole("Admin"),
        validateBody(createCategorySchema),
        categories.create,
    );
    router.patch(
        "/admin/categories/:categoryId",
        requireRole("Admin"),
        validateBody(updateCategorySchema),
        categories.update,
    );
    router.delete("/admin/categories/:categoryId", requireRole("Admin"), categories.delete);
}
