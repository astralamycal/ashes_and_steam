import type { ZodType } from "zod";
import type { ApiClientError, ApiFieldError } from "../api/api.ts";

export type FieldErrors = Record<string, string>;

// Le serveur répond en anglais : `labels` donne le message français de chaque champ.
export function fieldErrors(details: ApiFieldError[] = [], labels: FieldErrors = {}): FieldErrors {
    const errors: FieldErrors = {};
    for (const { field, message } of details) {
        errors[field] ??= labels[field] ?? message;
    }
    return errors;
}

// Mêmes règles que le serveur : valide avec le schéma Zod partagé avant l'envoi.
export function validate(schema: ZodType, values: unknown, labels: FieldErrors): FieldErrors {
    const result = schema.safeParse(values);
    if (result.success) return {};
    return fieldErrors(
        result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
        })),
        labels,
    );
}

// Erreurs d'authentification sans champ, ou rattachées à un champ (409).
export function authFailure(error: unknown): { fields?: FieldErrors; form?: string } {
    const { status, code } = error as Partial<ApiClientError>;
    if (code === "EMAIL_TAKEN") return { fields: { email: "Cet e-mail est déjà enregistré." } };
    if (code === "USERNAME_TAKEN") return { fields: { username: "Ce pseudo est déjà pris." } };
    const messages: Record<string, string> = {
        INVALID_CREDENTIALS: "E-mail ou mot de passe incorrect.",
        INVALID_TWO_FACTOR_CODE: "Code incorrect ou expiré, demandez\u2011en un nouveau.",
        TOO_MANY_ATTEMPTS: "Trop de tentatives : reconnectez-vous pour recevoir un nouveau code.",
        TWO_FACTOR_REQUIRED: "Votre connexion a expiré : recommencez depuis la page de connexion.",
        NETWORK_ERROR: "Serveur injoignable. Réessayez dans un instant.",
    };
    if (code && messages[code]) return { form: messages[code] };
    if (status === 409) return { form: "Un compte utilise déjà ces informations." };
    if (status === 429) return { form: "Trop de demandes : patientez un instant." };
    return { form: "Une erreur est survenue. Réessayez dans un instant." };
}
