import type { RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import { z } from "zod";
import { ApiError } from "./errors.ts";

export type ValidatedBodyHandler<Body> = RequestHandler<ParamsDictionary, unknown, Body>;

export function validateBody<Schema extends z.ZodType>(
    schema: Schema,
): ValidatedBodyHandler<z.output<Schema>> {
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
