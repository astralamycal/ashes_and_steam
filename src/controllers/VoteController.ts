import type { Request, RequestHandler } from "express";
import type { CastVoteInput } from "../models/vote.schema.ts";
import { ApiError } from "../middlewares/errors.ts";
import { VoteService, type VoteServiceContract } from "../services/VoteService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class VoteController {
    private service?: VoteServiceContract;

    constructor(service?: VoteServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            const votes = await this.getService().getVotes(
                parseIdParam(req.params.decreeId, "Decree ID"),
            );
            res.status(200).json({ data: votes });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const votes = await this.getService().castVote(
                parseIdParam(req.params.decreeId, "Decree ID"),
                this.userId(req),
                req.body as CastVoteInput,
            );
            res.status(201).json({ data: votes });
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

    private getService(): VoteServiceContract {
        this.service ??= new VoteService();
        return this.service;
    }
}
