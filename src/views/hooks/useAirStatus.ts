import { useState } from "react";
import { useApi } from "./useApi.ts";
import { useSocket } from "./useSocket.ts";
import type { AirStatusDto } from "../../shared/dto/index.ts";

// Nombre de barres du graphique « Dernières mesures » (maquette).
export const AIR_HISTORY_SIZE = 24;

// État courant de l'air : valeur à l'ouverture (GET /api/air), puis mises à jour en direct.
export function useAirStatus(): AirStatusDto | undefined {
    return useAirReadings().status;
}

// Le serveur ne garde pas d'historique : la page retient les taux reçus depuis son ouverture.
export function useAirReadings() {
    const { data, error } = useApi<AirStatusDto>("/air");
    const [live, setLive] = useState<AirStatusDto>();
    const [received, setReceived] = useState<number[]>([]);
    useSocket<AirStatusDto>("air_quality", (next) => {
        setLive(next);
        setReceived((levels) => [...levels, next.level].slice(-AIR_HISTORY_SIZE));
    });

    const history = [...(data ? [data.level] : []), ...received].slice(-AIR_HISTORY_SIZE);
    return { status: live ?? data, failed: error !== undefined && !live, history };
}
