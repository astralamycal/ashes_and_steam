import { Type } from "../../../generated/prisma/enums.ts";
import type { Log, Prisma } from "../../../generated/prisma/client.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";

export interface AddLogInput {
    type: Type;
    message: string;
    user_id?: number;
}

export interface GetLogsOptions {
    limit?: number;
    before?: Date;
}

interface LogDatabase {
    log: {
        create(args: { data: Prisma.LogUncheckedCreateInput }): Promise<Log>;
        findMany(args: {
            where: Prisma.LogWhereInput;
            orderBy: Prisma.LogOrderByWithRelationInput;
            take: number;
        }): Promise<Log[]>;
    };
}

export class LogServiceError extends Error {
    constructor(
        public readonly code: "INVALID_INPUT" | "DATABASE_ERROR",
        message: string,
        cause?: unknown,
    ) {
        super(message, { cause });
        this.name = "LogServiceError";
    }
}

export class LogService {
    constructor(private readonly db: LogDatabase = getPrismaClient()) {}

    async addLog(input: AddLogInput): Promise<Log> {
        this.validateAddLogInput(input);

        try {
            return await this.db.log.create({
                data: {
                    type: input.type,
                    message: input.message.trim(),
                    user_id: input.user_id ?? null,
                },
            });
        } catch (error) {
            throw new LogServiceError("DATABASE_ERROR", "Failed to create log entry", error);
        }
    }

    async getLogs(options: GetLogsOptions = {}): Promise<Log[]> {
        this.validateGetLogsOptions(options);

        try {
            return await this.db.log.findMany({
                where: {
                    created_at: options.before ? { lt: options.before } : undefined,
                },
                orderBy: { created_at: "desc" },
                take: options.limit ?? 10,
            });
        } catch (error) {
            throw new LogServiceError("DATABASE_ERROR", "Failed to fetch log entries", error);
        }
    }

    private validateAddLogInput(input: AddLogInput): void {
        if (!input || typeof input !== "object") {
            throw new LogServiceError("INVALID_INPUT", "Log input is required");
        }
        if (!Object.values(Type).includes(input.type)) {
            throw new LogServiceError("INVALID_INPUT", "Log type is invalid");
        }
        if (typeof input.message !== "string" || input.message.trim().length === 0) {
            throw new LogServiceError("INVALID_INPUT", "Log message must not be empty");
        }
        if (
            input.user_id !== undefined &&
            (!Number.isSafeInteger(input.user_id) || input.user_id <= 0)
        ) {
            throw new LogServiceError("INVALID_INPUT", "User ID must be a positive integer");
        }
    }

    private validateGetLogsOptions(options: GetLogsOptions): void {
        if (!options || typeof options !== "object") {
            throw new LogServiceError("INVALID_INPUT", "Log query options must be an object");
        }
        if (
            options.limit !== undefined &&
            (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 100)
        ) {
            throw new LogServiceError(
                "INVALID_INPUT",
                "limit must be an integer between 1 and 100",
            );
        }
        if (
            options.before !== undefined &&
            (!(options.before instanceof Date) || Number.isNaN(options.before.getTime()))
        ) {
            throw new LogServiceError("INVALID_INPUT", "before must be a valid date");
        }
    }
}
