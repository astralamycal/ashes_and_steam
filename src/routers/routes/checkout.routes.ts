import type { RequestHandler, Router } from "express";
import { requireAuthenticated, requireRole } from "../../middlewares/auth.ts";
import { addCartItemSchema, updateCartItemSchema } from "../../shared/schemas/cart.schema.ts";
import {
    createPromoCodeSchema,
    updatePromoCodeSchema,
    validatePromoCodeSchema,
} from "../../shared/schemas/promoCode.schema.ts";
import { stripeCheckoutSchema } from "../../shared/schemas/stripe.schema.ts";
import { checkoutSchema } from "../../shared/schemas/transaction.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { CartController } from "../../controllers/checkout/CartController.ts";
import type { PromoCodeController } from "../../controllers/checkout/PromoCodeController.ts";
import type { TransactionController } from "../../controllers/checkout/TransactionController.ts";
import type { StripeController } from "../../controllers/checkout/StripeController.ts";

// Panier, codes promo, achats en cuivre et paiement Stripe simulé.
export function registerCheckoutRoutes(
    router: Router,
    {
        cart,
        promoCodes,
        transactions,
        stripe,
    }: {
        cart: CartController;
        promoCodes: PromoCodeController;
        transactions: TransactionController;
        stripe: StripeController;
    },
    userWriteDuringAlert: RequestHandler,
): void {
    router.get("/cart", requireAuthenticated, cart.get);
    router.post(
        "/cart/items",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(addCartItemSchema),
        cart.addItem,
    );
    router.patch(
        "/cart/items/:productId",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(updateCartItemSchema),
        cart.updateItem,
    );
    router.delete(
        "/cart/items/:productId",
        requireAuthenticated,
        userWriteDuringAlert,
        cart.removeItem,
    );

    router.get("/admin/promo-codes", requireRole("Admin"), promoCodes.list);
    router.post(
        "/admin/promo-codes",
        requireRole("Admin"),
        validateBody(createPromoCodeSchema),
        promoCodes.create,
    );
    router.patch(
        "/admin/promo-codes/:promoCodeId",
        requireRole("Admin"),
        validateBody(updatePromoCodeSchema),
        promoCodes.update,
    );
    router.post(
        "/promo-codes/validate",
        requireAuthenticated,
        validateBody(validatePromoCodeSchema),
        promoCodes.validate,
    );

    router.get("/transactions", requireAuthenticated, transactions.list);
    router.get("/transactions/:transactionId", requireAuthenticated, transactions.get);
    router.post(
        "/transactions",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(checkoutSchema),
        transactions.checkout,
    );
    router.post(
        "/stripe/checkout",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(stripeCheckoutSchema),
        stripe.createCheckout,
    );
    router.post(
        "/checkout/stripe",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(stripeCheckoutSchema),
        stripe.createCheckout,
    );
    router.post("/stripe/webhook", stripe.webhook);
}
