import { Prisma } from "../../generated/prisma/client.ts";
import { ApiError, type ApiErrorStatus } from "../middlewares/errors.ts";

export type PrismaErrorCode = "P2002" | "P2003" | "P2025";

export interface PrismaErrorResponse {
    status: ApiErrorStatus;
    code: string;
    message: string;
}

export type PrismaErrorMappings = Partial<Record<PrismaErrorCode, PrismaErrorResponse>>;

export function isPrismaKnownRequestError(
    error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
    return error instanceof Prisma.PrismaClientKnownRequestError;
}

export function isPrismaErrorCode(error: unknown, code: PrismaErrorCode): boolean {
    return isPrismaKnownRequestError(error) && error.code === code;
}

export function getPrismaErrorFields(error: Prisma.PrismaClientKnownRequestError): string[] {
    const target = error.meta?.target;
    if (Array.isArray(target)) {
        return target.map(String);
    }
    return typeof target === "string" ? [target] : [];
}

export function mapPrismaError(error: unknown, mappings: PrismaErrorMappings): unknown {
    if (!isPrismaKnownRequestError(error)) {
        return error;
    }

    const mapping = mappings[error.code as PrismaErrorCode];
    return mapping
        ? new ApiError(mapping.status, mapping.code, mapping.message)
        : error;
}
