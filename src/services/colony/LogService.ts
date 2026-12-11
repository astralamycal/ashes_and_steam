import { Prisma } from "../../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { broadcast } from "../ws/Connection.ts";
import { ApiError } from "../../middlewares/errors.ts";

const logSelect = {
    id: true,
    type: true,
    category: true,
    message: true,
    user_id: true,
    created_at: true,
} as const;

type LogRecord = Prisma.LogGetPayload<{ select: typeof logSelect }>;

interface LogDatabase {
    log: {
        create(args: { data: Prisma.LogUncheckedCreateInput }): Promise<LogRecord>;
        findMany(args: {
            where?: { category: LogCategory };
            orderBy: { created_at: "desc" };
            skip: number;
            take: number;
            select: typeof logSelect;
        }): Promise<LogRecord[]>;
        count(args?: { where?: { category: LogCategory } }): Promise<number>;
    };
}

export interface LogOptions {
    userId?: number;
}

export interface AddLogInput {
    type: Type;
    category: LogCategory;
    message: string;
    user_id?: number;
}

export interface LogEntry {
    id: number;
    type: Type;
    category: LogCategory;
    message: string;
    userId: number | null;
    createdAt: Date;
}

export interface LogServiceContract {
    getLogs(options?: {
        offset: number;
        limit: number;
        category?: LogCategory;
    }): Promise<{ logs: LogEntry[]; total: number }>;
}

export { ApiError as LogServiceError };

export function isSafePublicLogMessage(message: string): boolean {
    if (message.trim().toLowerCase() === "code 2fa refusé") {
        return true;
    }

    const sensitivePatterns = [
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
        /\b(?:password|passwd|passphrase|mot de passe|2fa|otp)\b/i,
        /\b(?:code|pin)\s*[:=#-]?\s*[A-Z0-9-]{4,}\b/i,
        /\b\d{4,8}\b/,
        /(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w.])/,
        /(?<![\w:])(?:[A-F0-9]{0,4}:){2,7}[A-F0-9]{0,4}(?![\w:])/i,
    ];

    return !sensitivePatterns.some((pattern) => pattern.test(message));
}

export class LogService implements LogServiceContract {
    constructor(
        private readonly db: LogDatabase = getPrismaClient(),
        private readonly notify: typeof broadcast = broadcast,
    ) {}

    async logEvent(
        type: Type,
        message: string,
        category: LogCategory,
        options: LogOptions = {},
    ): Promise<LogRecord | undefined> {
        this.validateLogEvent(type, message, category, options);

        let saved: LogRecord;
        try {
            saved = await this.db.log.create({
                data: {
                    type,
                    category,
                    message: message.trim(),
                    user_id: options.userId ?? null,
                },
            });
        } catch (error) {
            console.error("Failed to write application log", error);
            return undefined;
        }

        try {
            this.notify("public", "log", {
                id: saved.id,
                type: saved.type,
                category: saved.category,
                message: saved.message,
                createdAt: saved.created_at.toISOString(),
            });
        } catch (error) {
            console.error("Failed to broadcast public application log", error);
        }

        return saved;
    }

    addLog(input: AddLogInput): Promise<LogRecord | undefined> {
        return this.logEvent(input.type, input.message, input.category, {
            userId: input.user_id,
        });
    }

    async getLogs(
        options: { offset: number; limit: number; category?: LogCategory } = {
            offset: 0,
            limit: 50,
        },
    ): Promise<{ logs: LogEntry[]; total: number }> {
        let logs: LogRecord[];
        let total: number;
        const where = options.category ? { category: options.category } : undefined;
        try {
            [logs, total] = await Promise.all([
                this.db.log.findMany({
                    ...(where ? { where } : {}),
                    orderBy: { created_at: "desc" },
                    skip: options.offset,
                    take: options.limit,
                    select: logSelect,
                }),
                this.db.log.count(where ? { where } : {}),
            ]);
        } catch (error) {
            throw new ApiError(
                500,
                "DATABASE_ERROR",
                "Failed to fetch log entries",
                undefined,
                error,
            );
        }

        return {
            logs: logs.map(({ id, type, category, message, user_id, created_at }) => ({
                id,
                type,
                category,
                message,
                userId: user_id,
                createdAt: created_at,
            })),
            total,
        };
    }

    private validateLogEvent(
        type: Type,
        message: string,
        category: LogCategory,
        options: LogOptions,
    ): void {
        if (!Object.values(Type).includes(type)) {
            throw new ApiError(400, "INVALID_INPUT", "Log type is invalid");
        }
        if (!Object.values(LogCategory).includes(category)) {
            throw new ApiError(400, "INVALID_INPUT", "Log category is invalid");
        }
        if (typeof message !== "string" || message.trim().length === 0) {
            throw new ApiError(400, "INVALID_INPUT", "Log message must not be empty");
        }
        if (
            options.userId !== undefined &&
            (!Number.isSafeInteger(options.userId) || options.userId <= 0)
        ) {
            throw new ApiError(400, "INVALID_INPUT", "User ID must be a positive integer");
        }
        if (!isSafePublicLogMessage(message)) {
            throw new ApiError(
                400,
                "INVALID_INPUT",
                "Public log messages must not contain sensitive data",
            );
        }
    }
}

export function logEvent(
    type: Type,
    message: string,
    category: LogCategory,
    options: LogOptions = {},
): Promise<LogRecord | undefined> {
    let service: LogService;
    try {
        service = new LogService();
    } catch (error) {
        console.error("Failed to initialize application log service", error);
        return Promise.resolve(undefined);
    }

    return service.logEvent(type, message, category, options);
}
