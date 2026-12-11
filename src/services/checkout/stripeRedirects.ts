import { ApiServiceError } from "../ApiServiceError.ts";

export function allowedOrigin(): string {
    const rawOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
    try {
        return new URL(rawOrigin).origin;
    } catch {
        return "http://localhost:5173";
    }
}

export function resolveRedirectUrl(
    candidate: string | undefined,
    fallback: string,
    origin: string,
): string {
    if (!candidate) {
        return fallback;
    }
    try {
        const parsed = new URL(candidate);
        if (parsed.origin !== origin) {
            throw new ApiServiceError(
                400,
                "VALIDATION_ERROR",
                "Redirect URL origin is not allowed",
            );
        }
        return parsed.toString();
    } catch (error) {
        if (error instanceof ApiServiceError) {
            throw error;
        }
        throw new ApiServiceError(400, "VALIDATION_ERROR", "Invalid redirect URL");
    }
}
