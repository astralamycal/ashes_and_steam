import { useState } from "react";
import { useApi } from "./useApi.ts";
import { useSocket } from "./useSocket.ts";
import type { AirStatusDto } from "../shared/dto/index.ts";

export type AirStatus = Pick<AirStatusDto, "level" | "threshold" | "alert" | "manualAlert">;

// État courant de l'air : valeur à l'ouverture (GET /api/air), puis mises à jour en direct.
export function useAirStatus(): AirStatus | undefined {
    const { data } = useApi<AirStatus>("/air");
    const [live, setLive] = useState<AirStatus>();
    useSocket<AirStatus>("air_quality", setLive);

    return live ?? data;
}
