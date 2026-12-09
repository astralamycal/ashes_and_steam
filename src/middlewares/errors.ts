import type { ErrorRequestHandler, RequestHandler } from "express";

export type ApiErrorStatus = 400 | 401 | 403 | 404 | 409 | 500 | 503;

export interface ApiFieldError {
    field: string;
    message: string;
}

export class ApiError extends Error {
    constructor(
        public readonly status: ApiErrorStatus,
        public readonly code: string,
        message: string,
        public readonly details?: ApiFieldError[],
        public readonly cause?: unknown,
    ) {
        super(message, { cause });
        this.name = "ApiError";
    }
}

export const apiNotFoundHandler: RequestHandler = (req, _res, next) => {
    next(new ApiError(404, "NOT_FOUND", `No API route matches ${req.method} ${req.originalUrl}`));
};

export const apiErrorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    let apiError: ApiError;
    if (error instanceof ApiError) {
        apiError = error;
    } else if (isMalformedJson(error)) {
        apiError = new ApiError(400, "BAD_REQUEST", "Malformed JSON request body");
    } else {
        console.error("Unhandled API error", error);
        apiError = new ApiError(500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred");
    }

    res.status(apiError.status).json({
        error: {
            code: apiError.code,
            message: apiError.message,
            ...(apiError.details ? { details: apiError.details } : {}),
        },
    });
};

function isMalformedJson(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "type" in error &&
        error.type === "entity.parse.failed"
    );
}
