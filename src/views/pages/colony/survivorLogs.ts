import { api } from "../../api/api.ts";
import type { LogCategory as PublicLogCategory, PublicLogDto } from "../../../shared/dto/index.ts";

const pageSize = 50;

const logTypes = ["INFO", "WARNING", "ERROR"] as const;

export const categories = ["All", "Events", "Market", "Votes", "Alerts", "Survivors"] as const;

export const logTypeLabels: Record<PublicLogDto["type"], string> = {
    INFO: "Information",
    WARNING: "Avertissement",
    ERROR: "Erreur",
};

const logMessageTranslations: Record<string, string> = {
    "Account registered": "Compte créé",
    "Air pressure event": "Événement de pression atmosphérique",
    "Air toxicity alert cleared": "Alerte de toxicité de l’air levée",
    "Air toxicity red alert triggered": "Alerte rouge de toxicité de l’air déclenchée",
    "Colony event created": "Événement de la colonie créé",
    "Colony event deleted": "Événement de la colonie supprimé",
    "Colony event updated": "Événement de la colonie modifié",
    "Copper value updated": "Cours du cuivre mis à jour",
    "Failed login": "Échec de connexion",
    "Power relay failed": "Défaillance du relais d’alimentation",
    "Product price changed": "Prix d’un article modifié",
    "Product purchased": "Article acheté",
    "Purchase completed": "Achat effectué",
    "Stripe purchase completed": "Achat Stripe confirmé",
    "Stripe purchase could not be completed": "Échec de l’achat Stripe",
    "Successful login": "Connexion réussie",
    "System online": "Système opérationnel",
    "System started": "Système démarré",
    "User account deleted": "Compte utilisateur supprimé",
    "Vote cast": "Vote enregistré",
    "Vote opened": "Vote ouvert",
};

const publicLogCategories = new Set<PublicLogCategory>([
    "EVENT",
    "MARKET",
    "VOTE",
    "ALERT",
    "SURVIVOR",
]);

const categoryToLogCategories: Record<Exclude<LogCategory, "All">, PublicLogCategory[]> = {
    Events: ["EVENT"],
    Market: ["MARKET"],
    Votes: ["VOTE"],
    Alerts: ["ALERT"],
    Survivors: ["SURVIVOR"],
};

export type LogCategory = (typeof categories)[number];

export function displayLogMessage(message: string): string {
    return logMessageTranslations[message] ?? message;
}

type LogResponse = {
    logs: PublicLogDto[];
    total: number;
    count: number;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

export function parseLog(value: unknown): PublicLogDto | null {
    if (
        !isRecord(value) ||
        typeof value.id !== "number" ||
        !Number.isSafeInteger(value.id) ||
        !logTypes.includes(value.type as PublicLogDto["type"]) ||
        typeof value.message !== "string"
    ) {
        return null;
    }

    const timestamp = value.createdAt ?? value.created_at;
    if (typeof timestamp !== "string" || Number.isNaN(Date.parse(timestamp))) {
        return null;
    }

    const category =
        typeof value.category === "string" &&
        publicLogCategories.has(value.category as PublicLogCategory)
            ? (value.category as PublicLogCategory)
            : undefined;

    return {
        id: value.id,
        type: value.type as PublicLogDto["type"],
        message: value.message,
        createdAt: new Date(timestamp).toISOString(),
        ...(category ? { category } : {}),
    };
}

export function mergeLogs(current: PublicLogDto[], incoming: PublicLogDto[]): PublicLogDto[] {
    const byId = new Map(current.map((log) => [log.id, log]));
    for (const log of incoming) {
        byId.set(log.id, log);
    }

    return [...byId.values()].sort(
        (left, right) =>
            Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id - left.id,
    );
}

function matchesCategory(log: PublicLogDto, category: LogCategory): boolean {
    if (category === "All") {
        return true;
    }

    if (log.category) {
        return categoryToLogCategories[category].includes(log.category);
    }

    const text = `${log.type} ${log.message}`.toLowerCase();
    const patterns: Record<Exclude<LogCategory, "All">, RegExp> = {
        Events: /\b(event|shift|maintenance|colony)\b/,
        Market: /\b(market|product|cart|purchase|payment|wallet|stock|copper)\b/,
        Votes: /\b(vote|voting|decree|ballot)\b/,
        Alerts: /\b(alert|toxicity)\b/,
        Survivors: /\b(account|login|registered|user)\b/,
    };

    return patterns[category].test(text);
}

export function filterLogs(
    logs: PublicLogDto[],
    query: string,
    category: LogCategory,
): PublicLogDto[] {
    const normalizedQuery = query.trim().toLowerCase();

    return logs.filter(
        (log) =>
            matchesCategory(log, category) &&
            (!normalizedQuery ||
                `${log.type} ${logTypeLabels[log.type]} ${log.message} ${displayLogMessage(log.message)}`
                    .toLowerCase()
                    .includes(normalizedQuery)),
    );
}

export async function loadLogs(offset: number): Promise<LogResponse> {
    const response = await api<unknown>(`/logs?limit=${pageSize}&offset=${offset}`);
    if (
        !isRecord(response) ||
        !Array.isArray(response.logs) ||
        typeof response.total !== "number" ||
        !Number.isSafeInteger(response.total) ||
        response.total < 0
    ) {
        throw new Error("La réponse du journal est invalide.");
    }

    return {
        logs: response.logs.map(parseLog).filter((log): log is PublicLogDto => log !== null),
        total: response.total,
        count: response.logs.length,
    };
}
