import type { Request, RequestHandler } from "express";
import type { CastVoteInput } from "../../shared/schemas/vote.schema.ts";
import { toVoteSummaryDto } from "../../mappers/colony.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { VoteService, type VoteServiceContract } from "../../services/colony/VoteService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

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
            res.status(200).json({ data: toVoteSummaryDto(votes) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CastVoteInput> = async (req, res, next) => {
        try {
            const votes = await this.getService().castVote(
                parseIdParam(req.params.decreeId, "Decree ID"),
                this.userId(req),
                req.body,
            );
            res.status(201).json({ data: toVoteSummaryDto(votes) });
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
