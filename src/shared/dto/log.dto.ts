export type LogType = "INFO" | "WARNING" | "ERROR";

export interface LogDto {
    id: number;
    type: LogType;
    message: string;
    userId: number | null;
    createdAt: string;
}

export type PublicLogDto = Omit<LogDto, "userId">;
