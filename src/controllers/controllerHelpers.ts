import { z } from "zod";
import { ApiError } from "../middlewares/errors.ts";
import { ApiServiceError } from "../services/ApiServiceError.ts";

const positiveIdSchema = z.coerce.number().int().positive().max(2_147_483_647);

export function parseIdParam(value: unknown, label: string): number {
    const result = positiveIdSchema.safeParse(value);
    if (!result.success) {
        throw new ApiError(400, "VALIDATION_ERROR", `${label} must be a positive integer`);
    }
    return result.data;
}

export function mapServiceError(error: unknown): unknown {
    if (error instanceof ApiServiceError) {
        return new ApiError(error.status, error.code, error.message);
    }
    return error;
}
