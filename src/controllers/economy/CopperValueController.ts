import type { RequestHandler } from "express";
import {
    copperValueQuerySchema,
    type CreateCopperValueInput,
} from "../../shared/schemas/copperValue.schema.ts";
import {
    CopperValueService,
    type CopperValueServiceContract,
} from "../../services/economy/CopperValueService.ts";
import { toCopperValueDto } from "../../mappers/catalog.mapper.ts";
import { mapServiceError, parseQuery } from "../requestHelpers.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";

export class CopperValueController {
    private service?: CopperValueServiceContract;

    constructor(service?: CopperValueServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            const query = parseQuery(copperValueQuerySchema, req.query);
            const page = await this.getService().listValues(query);
            res.status(200).json({
                data: page.values,
                pagination: { total: page.total, limit: page.limit, offset: page.offset },
            });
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
