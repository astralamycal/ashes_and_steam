import type { RequestHandler } from "express";
import {
    CopperValueService,
    type CopperValueServiceContract,
} from "../services/CopperValueService.ts";
import { mapServiceError } from "./controllerHelpers.ts";

export class CopperValueController {
    private service?: CopperValueServiceContract;

    constructor(service?: CopperValueServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listValues() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    latest: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().latestValue() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): CopperValueServiceContract {
        this.service ??= new CopperValueService();
        return this.service;
    }
}
