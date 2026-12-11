import { ApiClientError, api } from "../../api/api.ts";
import { loadCurrentUser } from "../../api/auth.ts";

export const confirmations = {
    save: { title: "Enregistrer mes modifications", button: "Confirmer" },
    export: { title: "Télécharger mes données", button: "Confirmer le téléchargement" },
    delete: { title: "Supprimer mon compte", button: "Supprimer définitivement" },
};

export type EditableProfile = {
    username: string;
    email: string;
};

export type ProfileChanges = {
    username: string;
    currentPassword: string;
    newPassword: string;
};

export type PageMessage = {
    variant: "success" | "error";
    text: string;
};

export function isSessionAuthenticationError(error: unknown): error is ApiClientError {
    return (
        error instanceof ApiClientError && error.status === 401 && error.code === "UNAUTHENTICATED"
    );
}

export async function loadEditableProfile(redirectTo: (path: string) => void) {
    const user = await loadCurrentUser(redirectTo);
    if (!user) {
        return null;
    }

    try {
        const profile = await api<EditableProfile>("/me");
        return { username: profile.username, email: profile.email };
    } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
            redirectTo("/login");
            return null;
        }

        throw error;
    }
}

export function downloadJson(data: unknown) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ashes-and-steam-data.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
