export type ApiFieldError = { field: string; message: string };

export class ApiClientError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details?: ApiFieldError[];

    constructor(status: number, code: string, message: string, details?: ApiFieldError[]) {
        super(message);
        this.name = "ApiClientError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

type ApiOptions = { method?: string; body?: unknown };

// Seul point d'accès à l'API : renvoie `data`, ou lève une ApiClientError.
export async function api<T>(path: string, { method = "GET", body }: ApiOptions = {}): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`/api${path}`, {
            method,
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new ApiClientError(0, "NETWORK_ERROR", "Unable to reach the server");
    }

    let payload: { data?: T; error?: { code: string; message: string; details?: ApiFieldError[] } };
    try {
        payload = await response.json();
    } catch {
        throw new ApiClientError(response.status, "INVALID_RESPONSE", "Unreadable server response");
    }

    if (!response.ok || payload.error) {
        const { code = "UNKNOWN", message = "Unknown error", details } = payload.error ?? {};
        throw new ApiClientError(response.status, code, message, details);
    }

    return payload.data as T;
}
