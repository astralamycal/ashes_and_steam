import { useState } from "react";
import { useApi } from "./useApi.ts";
import { useSocket } from "./useSocket.ts";
import type { AirStatusDto } from "../shared/dto/index.ts";

// État courant de l'air : valeur à l'ouverture (GET /api/air), puis mises à jour en direct.
export function useAirStatus(): AirStatusDto | undefined {
    const { data } = useApi<AirStatusDto>("/air");
    const [live, setLive] = useState<AirStatusDto>();
    useSocket<AirStatusDto>("air_quality", setLive);

    return live ?? data;
}
