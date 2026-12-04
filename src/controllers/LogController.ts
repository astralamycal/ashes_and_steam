import type { RequestHandler } from "express";
import { LogService, type LogServiceContract } from "../services/LogService.ts";

export class LogController {
    private service?: LogServiceContract;

    constructor(service?: LogServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().getLogs() });
        } catch (error) {
            next(error);
        }
    };

    private getService(): LogServiceContract {
        this.service ??= new LogService();
        return this.service;
    }
}
