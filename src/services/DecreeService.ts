import { Prisma } from "../../generated/prisma/client.ts";
import type {
    CreateDecreeInput,
    UpdateDecreeStatusInput,
} from "../shared/schemas/decree.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const decreeSelect = {
    id: true,
    title: true,
    description: true,
    creator_id: true,
    expiration: true,
    open: true,
    creator: { select: { id: true, username: true } },
} as const;

type DecreeRecord = Prisma.DecreeGetPayload<{ select: typeof decreeSelect }>;

interface DecreeDatabase {
    decree: {
        findMany(args: {
            orderBy: { expiration: "asc" };
            select: typeof decreeSelect;
        }): Promise<DecreeRecord[]>;
        findUnique(args: {
            where: { id: number };
            select: typeof decreeSelect;
        }): Promise<DecreeRecord | null>;
        create(args: {
            data: {
                title: string;
                description: string;
                creator_id: number;
                expiration: Date;
            };
            select: typeof decreeSelect;
        }): Promise<DecreeRecord>;
        update(args: {
            where: { id: number };
            data: UpdateDecreeStatusInput;
            select: typeof decreeSelect;
        }): Promise<DecreeRecord>;
    };
}

export interface DecreeServiceContract {
    listDecrees(): Promise<DecreeRecord[]>;
    getDecree(id: number): Promise<DecreeRecord>;
    createDecree(creatorId: number, input: CreateDecreeInput): Promise<DecreeRecord>;
    updateDecreeStatus(id: number, input: UpdateDecreeStatusInput): Promise<DecreeRecord>;
}

export class DecreeService implements DecreeServiceContract {
    constructor(private readonly db: DecreeDatabase = getPrismaClient()) {}

    listDecrees(): Promise<DecreeRecord[]> {
        return this.db.decree.findMany({ orderBy: { expiration: "asc" }, select: decreeSelect });
    }

    async getDecree(id: number): Promise<DecreeRecord> {
        const decree = await this.db.decree.findUnique({
            where: { id },
            select: decreeSelect,
        });
        if (!decree) {
            throw new ApiServiceError(404, "DECREE_NOT_FOUND", "Decree does not exist");
        }
        return decree;
    }

    async createDecree(creatorId: number, input: CreateDecreeInput): Promise<DecreeRecord> {
        try {
            return await this.db.decree.create({
                data: {
                    title: input.title,
                    description: input.description,
                    creator_id: creatorId,
                    expiration: new Date(input.expiration),
                },
                select: decreeSelect,
            });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
                throw new ApiServiceError(404, "USER_NOT_FOUND", "Decree creator does not exist");
            }
            throw error;
        }
    }

    async updateDecreeStatus(id: number, input: UpdateDecreeStatusInput): Promise<DecreeRecord> {
        try {
            return await this.db.decree.update({
                where: { id },
                data: input,
                select: decreeSelect,
            });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
                throw new ApiServiceError(404, "DECREE_NOT_FOUND", "Decree does not exist");
            }
            throw error;
        }
    }
}
