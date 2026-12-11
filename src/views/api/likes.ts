import { useState } from "react";
import type { ProductLikeDto } from "../../shared/dto/index.ts";
import { ApiClientError, api } from "./api.ts";

// Réponse de POST et DELETE /api/products/:id/likes.
export type LikeState = ProductLikeDto;

const setLike = (productId: number, liked: boolean) =>
    api<ProductLikeDto>(`/products/${productId}/likes`, { method: liked ? "POST" : "DELETE" });

// Le serveur répond en anglais : le message affiché dépend du code d'erreur.
export function likeErrorMessage(error: unknown) {
    if (error instanceof ApiClientError && error.status === 401) {
        return "Connectez-vous pour aimer un article.";
    }
    return "Impossible de modifier votre j'aime. Réessayez dans un instant.";
}

// Garde le dernier état renvoyé par le serveur pour chaque article aimé ou « désaimé ».
// `notify` reçoit le message d'erreur, ou "" quand le j'aime a réussi.
export function useLikes(notify: (message: string) => void) {
    const [states, setStates] = useState<Record<number, LikeState>>({});
    const [pending, setPending] = useState(false);

    async function toggle(productId: number, liked: boolean) {
        // Un clic à la fois : sans cela, deux clics rapides enverraient deux requêtes opposées.
        if (pending) return;
        setPending(true);
        try {
            const state = await setLike(productId, !liked);
            setStates((current) => ({ ...current, [productId]: state }));
            notify("");
        } catch (error) {
            notify(likeErrorMessage(error));
        } finally {
            setPending(false);
        }
    }

    return { states, toggle };
}
