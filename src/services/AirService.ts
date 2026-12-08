import { Type } from "../../generated/prisma/enums.ts";
import { toAirStatusDto } from "../mappers/toDto.ts";
import type { AirAlertInput } from "../shared/schemas/air.schema.ts";
import { logEvent, type LogService } from "./LogService.ts";
import { broadcast } from "./ws/Connection.ts";

export const DEFAULT_SULFUR_LEVEL = 38;
export const SULFUR_THRESHOLD = 80;

export interface AirStatus {
    level: number;
    threshold: number;
    alert: boolean;
    manualAlert: boolean;
    updatedAt: Date;
}

export interface AirServiceContract {
    getStatus(): AirStatus;
    setManualAlert(input: AirAlertInput, actorId?: number): Promise<AirStatus>;
}

export class AirService implements AirServiceContract {
    private level = DEFAULT_SULFUR_LEVEL;
    private manualAlert = false;
    private updatedAt = new Date();

    constructor(
        private readonly logs: Pick<LogService, "logEvent"> = { logEvent },
        private readonly notify: typeof broadcast = broadcast,
    ) {}

    getStatus(): AirStatus {
        return {
            level: this.level,
            threshold: SULFUR_THRESHOLD,
            alert: this.manualAlert || this.level > SULFUR_THRESHOLD,
            manualAlert: this.manualAlert,
            updatedAt: this.updatedAt,
        };
    }

    async setManualAlert(input: AirAlertInput, actorId?: number): Promise<AirStatus> {
        if (input.level !== undefined) {
            this.level = input.level;
        }
        if (input.active !== undefined) {
            this.manualAlert = input.active;
            if (!input.active && input.level === undefined && this.level > SULFUR_THRESHOLD) {
                this.level = DEFAULT_SULFUR_LEVEL;
            }
        }
        this.updatedAt = new Date();

        const status = this.getStatus();
        await this.logs.logEvent(
            status.alert ? Type.WARNING : Type.INFO,
            status.alert ? "Air toxicity red alert triggered" : "Air toxicity alert cleared",
            actorId === undefined ? {} : { userId: actorId },
        );

        try {
            this.notify("public", "air_quality", toAirStatusDto(status));
        } catch (error) {
            console.error("Failed to broadcast air quality status", error);
        }

        return status;
    }
}
