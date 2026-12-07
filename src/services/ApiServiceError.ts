import type { ApiErrorStatus } from "../middlewares/errors.ts";

export class ApiServiceError extends Error {
    constructor(
        public readonly status: ApiErrorStatus,
        public readonly code: string,
        message: string,
    ) {
        super(message);
        this.name = "ApiServiceError";
    }
}
