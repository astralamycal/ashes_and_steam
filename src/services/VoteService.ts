import { Prisma } from "../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { CastVoteInput } from "../shared/schemas/vote.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { logEvent } from "./LogService.ts";
import { isPrismaErrorCode } from "../utils/PrismaErrors.ts";

interface VoteDatabase {
    decree: {
        findUnique(args: {
            where: { id: number };
            select: { id: true; open: true; expiration: true };
        }): Promise<{ id: number; open: boolean; expiration: Date } | null>;
    };
    vote: {
        count(args: { where: { decree_id: number; vote: boolean } }): Promise<number>;
        findUnique(args: {
            where: { decree_id_user_id: { decree_id: number; user_id: number } };
        }): Promise<{ id: number } | null>;
        create(args: { data: { decree_id: number; user_id: number; vote: boolean } }): Promise<{
            id: number;
        }>;
    };
}

export interface VoteSummary {
    decreeId: number;
    yes: number;
    no: number;
    total: number;
}

export interface VoteServiceContract {
    getVotes(decreeId: number): Promise<VoteSummary>;
    castVote(decreeId: number, userId: number, input: CastVoteInput): Promise<VoteSummary>;
}

export class VoteService implements VoteServiceContract {
    constructor(private readonly db: VoteDatabase = getPrismaClient()) {}

    async getVotes(decreeId: number): Promise<VoteSummary> {
        await this.requireDecree(decreeId);
        const [yes, no] = await Promise.all([
            this.db.vote.count({ where: { decree_id: decreeId, vote: true } }),
            this.db.vote.count({ where: { decree_id: decreeId, vote: false } }),
        ]);
        return { decreeId, yes, no, total: yes + no };
    }

    async castVote(decreeId: number, userId: number, input: CastVoteInput): Promise<VoteSummary> {
        const decree = await this.requireDecree(decreeId);
        if (!decree.open || decree.expiration <= new Date()) {
            throw new ApiServiceError(409, "DECREE_CLOSED", "This decree is no longer open");
        }

        const key = { decree_id: decreeId, user_id: userId };
        if (await this.db.vote.findUnique({ where: { decree_id_user_id: key } })) {
            throw new ApiServiceError(409, "ALREADY_VOTED", "This user has already voted");
        }

        try {
            await this.db.vote.create({ data: { ...key, vote: input.vote } });
        } catch (error) {
            if (isPrismaErrorCode(error, "P2002")) {
                throw new ApiServiceError(409, "ALREADY_VOTED", "This user has already voted");
            }
            throw error;
        }

        const summary = await this.getVotes(decreeId);
        await logEvent(Type.INFO, "Vote cast", LogCategory.VOTE, { userId });
        return summary;
    }

    private async requireDecree(
        id: number,
    ): Promise<{ id: number; open: boolean; expiration: Date }> {
        const decree = await this.db.decree.findUnique({
            where: { id },
            select: { id: true, open: true, expiration: true },
        });
        if (!decree) {
            throw new ApiServiceError(404, "DECREE_NOT_FOUND", "Decree does not exist");
        }
        return decree;
    }
}
