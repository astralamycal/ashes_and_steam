import { useEffect, useState } from "react";
import { ApiClientError, api } from "./api.ts";

type ApiState<T> = { data?: T; error?: ApiClientError; loading: boolean };

// Charge `path` à l'ouverture de la page et à chaque appel de `retry`.
export function useApi<T>(path: string) {
    const [state, setState] = useState<ApiState<T>>({ loading: true });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        // Ignore la réponse d'une requête périmée (changement de page, nouvel essai).
        let current = true;
        setState({ loading: true });
        api<T>(path)
            .then((data) => current && setState({ data, loading: false }))
            .catch((error: ApiClientError) => current && setState({ error, loading: false }));
        return () => {
            current = false;
        };
    }, [path, attempt]);

    return { ...state, retry: () => setAttempt((count) => count + 1) };
}
