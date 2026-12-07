import type { RequestHandler } from "express";
import type { AirAlertInput } from "../models/air.schema.ts";
import { AirService, type AirServiceContract } from "../services/AirService.ts";
import { mapServiceError } from "./HelperController.ts";

export class AirController {
    private service?: AirServiceContract;

    constructor(service?: AirServiceContract) {
        this.service = service;
    }

    get: RequestHandler = (_req, res, next) => {
        try {
            res.status(200).json({ data: this.getService().getStatus() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    setAlert: RequestHandler = async (req, res, next) => {
        try {
            const status = await this.getService().setManualAlert(
                req.body as AirAlertInput,
                req.session.user?.id,
            );
            res.status(200).json({ data: status });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): AirServiceContract {
        this.service ??= new AirService();
        return this.service;
    }
}
