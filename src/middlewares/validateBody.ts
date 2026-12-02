import type { RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "./errors.ts";

export function validateBody(schema: z.ZodType): RequestHandler {
    return (req, _res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            next(
                new ApiError(
                    400,
                    "VALIDATION_ERROR",
                    "Request body validation failed",
                    result.error.issues.map((issue) => ({
                        field: issue.path.join(".") || "body",
                        message: issue.message,
                    })),
                ),
            );
            return;
        }

        req.body = result.data;
        next();
    };
}
