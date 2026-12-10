export type LogType = "INFO" | "WARNING" | "ERROR";
export type LogCategory = "MARKET" | "VOTE" | "EVENT" | "ALERT" | "SURVIVOR";

export interface LogDto {
    id: number;
    type: LogType;
    category: LogCategory;
    message: string;
    userId: number | null;
    createdAt: string;
}

// The public page parser currently normalizes legacy payloads without category.
export type PublicLogDto = Omit<LogDto, "userId" | "category"> & { category?: LogCategory };
