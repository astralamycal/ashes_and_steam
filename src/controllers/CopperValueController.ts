import type { RequestHandler } from "express";
import type { CreateCopperValueInput } from "../shared/schemas/copperValue.schema.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import {
    CopperValueService,
    type CopperValueServiceContract,
} from "../services/CopperValueService.ts";
import { toCopperValueDto } from "../mappers/toDto.ts";
import { mapServiceError } from "./HelperController.ts";

export class CopperValueController {
    private service?: CopperValueServiceContract;

    constructor(service?: CopperValueServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const values = await this.getService().listValues();
            res.status(200).json({ data: values.map(toCopperValueDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    latest: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: toCopperValueDto(await this.getService().latestValue()) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateCopperValueInput> = async (req, res, next) => {
        try {
            const created = await this.getService().createValue(req.body);
            res.status(201).json({ data: toCopperValueDto(created) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): CopperValueServiceContract {
        this.service ??= new CopperValueService();
        return this.service;
    }
}
