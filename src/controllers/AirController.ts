import type { RequestHandler } from "express";
import type { AirAlertInput } from "../shared/schemas/air.schema.ts";
import { toAirStatusDto } from "../mappers/toDto.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import { AirService, type AirServiceContract } from "../services/AirService.ts";
import { mapServiceError } from "./HelperController.ts";

export class AirController {
    private service?: AirServiceContract;

    constructor(service?: AirServiceContract) {
        this.service = service;
    }

    isRedAlertActive(): boolean {
        return this.getService().getStatus().alert;
    }

    get: RequestHandler = (_req, res, next) => {
        try {
            res.status(200).json({ data: toAirStatusDto(this.getService().getStatus()) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    setAlert: ValidatedBodyHandler<AirAlertInput> = async (req, res, next) => {
        try {
            const status = await this.getService().setManualAlert(req.body, req.session.user?.id);
            res.status(200).json({ data: toAirStatusDto(status) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): AirServiceContract {
        this.service ??= new AirService();
        return this.service;
    }
}
