
import { Router } from "express";
import { z } from "zod";
import { AuthController, type AuthControllerServices } from "../controllers/AuthController.ts";
import { requireAuthenticated, requireRole } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validateBody.ts";
import { loginSchema, registerSchema } from "../models/auth.schema.ts";
import { createProductSchema, updateProductSchema } from "../models/product.schema.ts";
import { ProductController } from "../controllers/ProductController.ts";

export function createApiRouter(services: AuthControllerServices = {}) {
    const router = Router();
    const auth = new AuthController(services);
    const product = new ProductController();

    router.get("/health", (_req, res) => {
        res.status(200).json({ data: { status: "ok" } });
    });

    // Authentication routes
    router.post("/auth/register", validateBody(registerSchema), auth.register);
    router.post("/auth/login", validateBody(loginSchema), auth.login);
    router.post("/auth/logout", auth.logout);
    router.get("/auth/me", requireAuthenticated, auth.currentUser);

    // Product routes
    router.get("/products", product.getAllProducts.bind(product));
    router.get("/products/:id", product.getProductById.bind(product));

    // Only Admin can create products
    router.post(
        "/products",
        requireRole("Admin"),
        validateBody(createProductSchema),
        product.createProduct.bind(product),
    );

    // Admin and Editor can update products
    router.put(
        "/products/:id",
        requireRole("Admin", "Editor"),
        validateBody(updateProductSchema),
        product.updateProduct.bind(product),
    );

    // Only Admin can delete products
    router.delete(
        "/products/:id",
        requireRole("Admin"),
        product.deleteProduct.bind(product),
    );

    // Authenticated users can like products
    router.post(
        "/products/:id/like",
        requireAuthenticated,
        product.likeProduct.bind(product),
    );

    // Anyone can view products
    router.post("/products/:id/view", product.viewProduct.bind(product));

    // Test routes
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
