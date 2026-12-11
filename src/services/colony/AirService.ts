import { toAirStatusDto } from "../../mappers/colony.mapper.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import type { AirAlertInput } from "../../shared/schemas/air.schema.ts";
import { logEvent, type LogService } from "./LogService.ts";
import { broadcast } from "../ws/Connection.ts";
import { alertPriceService, type AlertPriceService } from "../economy/AlertPriceService.ts";

export const DEFAULT_SULFUR_LEVEL = 38;
export const SULFUR_THRESHOLD = 80;
export const MIN_SULFUR_LEVEL = 0;
export const MAX_SULFUR_LEVEL = 100;
export const SULFUR_LEVEL_STEP = 1;
export const AIR_UPDATE_INTERVAL_MS = 10_000;
const DIRECTION_CHANGE_CHANCE = 0.5;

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
    private direction: -1 | 1;

    constructor(
        private readonly logs: Pick<LogService, "logEvent"> = { logEvent },
        private readonly notify: typeof broadcast = broadcast,
        private readonly random: () => number = Math.random,
        private readonly alertPrices: Pick<AlertPriceService, "setActive"> = alertPriceService,
    ) {
        this.direction = this.random() < 0.5 ? -1 : 1;
        const updateTimer = setInterval(() => {
            void this.advanceReading();
        }, AIR_UPDATE_INTERVAL_MS);
        updateTimer.unref();
        void this.syncAlertPrices(false);
    }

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
        await this.syncAlertPrices(status.alert);
        await this.logs.logEvent(
            status.alert ? Type.WARNING : Type.INFO,
            status.alert ? "Air toxicity red alert triggered" : "Air toxicity alert cleared",
            LogCategory.ALERT,
            actorId === undefined ? {} : { userId: actorId },
        );

        this.broadcastStatus(status);

        return status;
    }

    async advanceReading(): Promise<AirStatus> {
        const previousAlert = this.getStatus().alert;
        const atBoundary =
            (this.level === MIN_SULFUR_LEVEL && this.direction < 0) ||
            (this.level === MAX_SULFUR_LEVEL && this.direction > 0);

        if (atBoundary || this.random() < DIRECTION_CHANGE_CHANCE) {
            this.direction = this.direction === 1 ? -1 : 1;
        }

        this.level = Math.min(
            MAX_SULFUR_LEVEL,
            Math.max(MIN_SULFUR_LEVEL, this.level + this.direction * SULFUR_LEVEL_STEP),
        );
        this.updatedAt = new Date();

        const status = this.getStatus();
        await this.syncAlertPrices(status.alert);
        if (status.alert !== previousAlert) {
            await this.logs.logEvent(
                status.alert ? Type.WARNING : Type.INFO,
                status.alert ? "Air toxicity red alert triggered" : "Air toxicity alert cleared",
                LogCategory.ALERT,
            );
        }
        this.broadcastStatus(status);
        return status;
    }

    private broadcastStatus(status: AirStatus): void {
        try {
            this.notify("public", "air_quality", toAirStatusDto(status));
        } catch (error) {
            console.error("Failed to broadcast air quality status", error);
        }
    }

    private async syncAlertPrices(active: boolean): Promise<void> {
        try {
            await this.alertPrices.setActive(active);
        } catch (error) {
            console.error("Failed to apply red alert price variation", error);
        }
    }
}
