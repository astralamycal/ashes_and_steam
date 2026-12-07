import type { RequestHandler } from "express";
import type { CreateCopperValueInput } from "../models/copperValue.schema.ts";
import {
    CopperValueService,
    type CopperValueServiceContract,
} from "../services/CopperValueService.ts";
import { mapServiceError } from "./HelperController.ts";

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

    create: RequestHandler = async (req, res, next) => {
        try {
            const created = await this.getService().createValue(req.body as CreateCopperValueInput);
            res.status(201).json({ data: created });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): CopperValueServiceContract {
        this.service ??= new CopperValueService();
        return this.service;
    }
}
