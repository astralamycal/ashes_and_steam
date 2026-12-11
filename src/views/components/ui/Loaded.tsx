import type { ReactNode } from "react";
import { adminErrorMessage } from "../../api/adminApi.ts";
import type { ApiClientError } from "../../api/api.ts";
import Button from "./Button.tsx";
import Message from "./Message.tsx";
import Loading from "./Loading.tsx";

type LoadState<T> = { data?: T; error?: ApiClientError; loading: boolean; retry: () => void };

// Les trois états d'un chargement : en cours, en erreur (avec « Réessayer »), chargé.
export default function Loaded<T>({
    state,
    children,
}: {
    state: LoadState<T>;
    children: (data: T) => ReactNode;
}) {
    if (state.loading) return <Loading />;
    if (state.error || state.data === undefined) {
        return (
            <Message variant="error">
                {adminErrorMessage(state.error, "Impossible de charger les données.")}{" "}
                <Button variant="secondary" onClick={state.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    }
    return <>{children(state.data)}</>;
}
