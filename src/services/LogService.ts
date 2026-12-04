import { Prisma } from "../../generated/prisma/client.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";

const logSelect = {
    id: true,
    type: true,
    message: true,
    user_id: true,
    created_at: true,
} as const;

type LogRecord = Prisma.LogGetPayload<{ select: typeof logSelect }>;

interface LogDatabase {
    log: {
        findMany(args: {
            orderBy: { created_at: "desc" };
            select: typeof logSelect;
        }): Promise<LogRecord[]>;
    };
}

export interface LogEntry {
    id: number;
    type: LogRecord["type"];
    message: string;
    userId: number | null;
    createdAt: Date;
}

export interface LogServiceContract {
    getLogs(): Promise<LogEntry[]>;
}

export class LogService implements LogServiceContract {
    constructor(private readonly db: LogDatabase = getPrismaClient()) {}

    async getLogs(): Promise<LogEntry[]> {
        const logs = await this.db.log.findMany({
            orderBy: { created_at: "desc" },
            select: logSelect,
        });

        return logs.map(({ id, type, message, user_id, created_at }) => ({
            id,
            type,
            message,
            userId: user_id,
            createdAt: created_at,
        }));
    }
}
