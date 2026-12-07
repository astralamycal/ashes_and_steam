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

export function parseQuery<TSchema extends z.ZodTypeAny>(
    schema: TSchema,
    query: unknown,
): z.infer<TSchema> {
    const parsed = schema.safeParse(query);
    if (!parsed.success) {
        throw new ApiError(
            400,
            "VALIDATION_ERROR",
            "Query validation failed",
            parsed.error.issues.map((issue) => ({
                field: issue.path.join(".") || "query",
                message: issue.message,
            })),
        );
    }
    return parsed.data;
}

export function mapServiceError(error: unknown): unknown {
    if (error instanceof ApiServiceError) {
        return new ApiError(error.status, error.code, error.message);
    }
    return error;
}
