import { useSyncExternalStore } from "react";

// Hors navigateur (rendu serveur, tests), la requête est fausse : la mise en page large s'applique.
export function useMediaQuery(query: string) {
    return useSyncExternalStore(
        (notify) => {
            const media = window.matchMedia(query);
            media.addEventListener("change", notify);
            return () => media.removeEventListener("change", notify);
        },
        () => window.matchMedia(query).matches,
        () => false,
    );
}
