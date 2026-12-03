import type { Request, RequestHandler } from "express";
import type { CreateDecreeInput, UpdateDecreeStatusInput } from "../models/decree.schema.ts";
import { ApiError } from "../middlewares/errors.ts";
import { DecreeService, type DecreeServiceContract } from "../services/DecreeService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class DecreeController {
    private service?: DecreeServiceContract;

    constructor(service?: DecreeServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listDecrees() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const decree = await this.getService().getDecree(
                parseIdParam(req.params.decreeId, "Decree ID"),
            );
            res.status(200).json({ data: decree });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const decree = await this.getService().createDecree(
                this.userId(req),
                req.body as CreateDecreeInput,
            );
            res.status(201).json({ data: decree });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    updateStatus: RequestHandler = async (req, res, next) => {
        try {
            const decree = await this.getService().updateDecreeStatus(
                parseIdParam(req.params.decreeId, "Decree ID"),
                req.body as UpdateDecreeStatusInput,
            );
            res.status(200).json({ data: decree });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): DecreeServiceContract {
        this.service ??= new DecreeService();
        return this.service;
    }
}
