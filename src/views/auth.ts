import { ApiClientError, api } from "./api.ts";

export type CurrentUser = {
    role: string;
};

export async function loadCurrentUser(redirectTo: (path: string) => void) {
    try {
        const response = await api<{ user?: CurrentUser }>("/auth/me");
        if (!response.user || response.user.role === "Guest") {
            redirectTo("/login");
            return null;
        }

        return response.user;
    } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
            redirectTo("/login");
            return null;
        }

        throw error;
    }
}
