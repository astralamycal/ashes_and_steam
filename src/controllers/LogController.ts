import type { RequestHandler } from "express";
import { paginationQuerySchema } from "../models/common.schema.ts";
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
            res.status(200).json({ data: await this.getService().getLogs(query) });
        } catch (error) {
            next(error);
        }
    };

    private getService(): LogServiceContract {
        this.service ??= new LogService();
        return this.service;
    }
}
