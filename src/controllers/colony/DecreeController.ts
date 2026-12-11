import type { Request, RequestHandler } from "express";
import type {
    CreateDecreeInput,
    UpdateDecreeStatusInput,
} from "../../shared/schemas/decree.schema.ts";
import { toDecreeDto } from "../../mappers/colony.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { DecreeService, type DecreeServiceContract } from "../../services/colony/DecreeService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class DecreeController {
    private service?: DecreeServiceContract;

    constructor(service?: DecreeServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const decrees = await this.getService().listDecrees();
            res.status(200).json({ data: decrees.map(toDecreeDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const decree = await this.getService().getDecree(
                parseIdParam(req.params.decreeId, "Decree ID"),
            );
            res.status(200).json({ data: toDecreeDto(decree) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateDecreeInput> = async (req, res, next) => {
        try {
            const decree = await this.getService().createDecree(this.userId(req), req.body);
            res.status(201).json({ data: toDecreeDto(decree) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    updateStatus: ValidatedBodyHandler<UpdateDecreeStatusInput> = async (req, res, next) => {
        try {
            const decree = await this.getService().updateDecreeStatus(
                parseIdParam(req.params.decreeId, "Decree ID"),
                req.body,
            );
            res.status(200).json({ data: toDecreeDto(decree) });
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
