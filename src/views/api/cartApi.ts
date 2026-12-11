import type { CartDto } from "../../shared/dto/index.ts";
import type { AddCartItemInput } from "../../shared/schemas/cart.schema.ts";
import { ApiClientError, api } from "./api.ts";

// Le compteur du panier dans l'en-tête se met à jour quand une page modifie le panier.
export const CART_CHANGED = "cart-changed";
export const notifyCartChanged = () => window.dispatchEvent(new Event(CART_CHANGED));

export const addCartItem = (productId: number, quantity: number) =>
    api<CartDto>("/cart/items", {
        method: "POST",
        body: { productId, quantity } satisfies AddCartItemInput,
    }).then((cart) => {
        notifyCartChanged();
        return cart;
    });

// Le serveur répond en anglais : le message affiché dépend du code d'erreur.
export function cartErrorMessage(error: unknown) {
    if (!(error instanceof ApiClientError)) return "Impossible d'ajouter l'article au panier.";
    if (error.status === 401) return "Connectez-vous pour ajouter un article au panier.";
    if (error.code === "INSUFFICIENT_STOCK") {
        return "Stock insuffisant : il n'en reste pas assez, ou vous l'avez déjà dans votre panier.";
    }
    if (error.code === "PRODUCT_NOT_FOUND") return "Cet article n'existe plus.";
    if (error.code === "NETWORK_ERROR") return "Serveur injoignable. Réessayez dans un instant.";
    return "Impossible d'ajouter l'article au panier.";
}

const MESSAGES: Record<string, string> = {
    INSUFFICIENT_FUNDS: "Solde insuffisant : il manque du cuivre pour payer cette commande.",
    INSUFFICIENT_STOCK: "Stock insuffisant : il n'en reste pas assez.",
    EMPTY_CART: "Votre panier est vide.",
    INVALID_PROMO_CODE: "Code promo invalide ou expiré.",
    PROMO_CODE_NOT_AUTHORIZED: "Ce code promo ne vous est pas destiné.",
    PRODUCT_NOT_FOUND: "Cet article n'existe plus.",
    NETWORK_ERROR: "Serveur injoignable. Réessayez dans un instant.",
};

// Panier, code promo et paiement : le serveur répond en anglais, on affiche selon le code.
export function purchaseErrorMessage(error: unknown, fallback: string) {
    if (!(error instanceof ApiClientError)) return fallback;
    if (error.status === 401) return "Connectez-vous pour continuer.";
    return MESSAGES[error.code] ?? fallback;
}
