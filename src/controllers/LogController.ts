import type { RequestHandler } from "express";
import { paginationQuerySchema } from "../shared/schemas/common.schema.ts";
import { toLogDto } from "../mappers/toDto.ts";
import { LogService, type LogServiceContract } from "../services/LogService.ts";
import { parseQuery } from "./HelperController.ts";

export class LogController {
    private service?: LogServiceContract;

    constructor(service?: LogServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (req, res, next) => {
        try {
            const query = parseQuery(paginationQuerySchema, req.query);
            const result = await this.getService().getLogs(query);
            res.status(200).json({
                data: { logs: result.logs.map(toLogDto), total: result.total },
            });
        } catch (error) {
            next(error);
        }
    };

    private getService(): LogServiceContract {
        this.service ??= new LogService();
        return this.service;
    }
}
