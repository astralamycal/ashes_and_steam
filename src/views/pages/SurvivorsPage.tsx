import { useCallback, useEffect, useRef, useState, type Ref } from "react";
import { api } from "../api.ts";
import type { LogCategory as PublicLogCategory, PublicLogDto } from "../../shared/dto/index.ts";
import Loading from "../components/Loading.tsx";
import Pagination from "../components/Pagination.tsx";
import { useFitCount } from "../useFitCount.ts";
import { useMediaQuery } from "../useMediaQuery.ts";
import "../assets/styles/survivors.css";

const pageSize = 50;
// Entrées par page avant la mesure de l'écran.
const PER_PAGE = 6;
const logTypes = ["INFO", "WARNING", "ERROR"] as const;
const categories = ["All", "Events", "Market", "Votes", "Alerts", "Survivors"] as const;
const logTypeLabels: Record<PublicLogDto["type"], string> = {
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

const categoryLabels: Record<LogCategory, string> = {
    All: "Tout",
    Events: "Événements",
    Market: "Marché",
    Votes: "Votes",
    Alerts: "Alertes",
    Survivors: "Survivants",
};

export type LogCategory = (typeof categories)[number];

function displayLogMessage(message: string): string {
    return logMessageTranslations[message] ?? message;
}

type LogResponse = {
    logs: PublicLogDto[];
    total: number;
    count: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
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

function getWebSocketUrl(): string {
    const url = new URL("/ws", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    return url.toString();
}

export function LiveStatus({ announcement }: { announcement: string }) {
    return (
        <p className="survivors-live" aria-live="polite">
            En direct — actualisation automatique. {announcement}
        </p>
    );
}

export function SurvivorLogList({
    logs,
    announcement,
    hasMore,
    isLoadingMore,
    onLoadMore,
    listRef,
}: {
    logs: PublicLogDto[];
    announcement: string;
    hasMore: boolean;
    isLoadingMore: boolean;
    onLoadMore: () => void;
    listRef?: Ref<HTMLUListElement>;
}) {
    return (
        <>
            <LiveStatus announcement={announcement} />
            {logs.length === 0 ? (
                <p className="survivors-empty">Aucune entrée de journal trouvée.</p>
            ) : (
                <ul className="survivors-log" ref={listRef}>
                    {logs.map((log) => {
                        const message = displayLogMessage(log.message);

                        return (
                            <li key={log.id}>
                                <article
                                    className={`survivors-entry survivors-entry-${log.type.toLowerCase()}`}
                                >
                                    <time dateTime={log.createdAt}>
                                        {new Date(log.createdAt).toLocaleString("fr-FR")}
                                    </time>
                                    <p className="survivors-type">
                                        <strong>{logTypeLabels[log.type]}</strong>
                                    </p>
                                    <h2 className="visually-hidden">
                                        {message.split(/[.!?]/, 1)[0] || message}
                                    </h2>
                                    <p className="survivors-message">{message}</p>
                                </article>
                            </li>
                        );
                    })}
                </ul>
            )}
            {hasMore && (
                <button type="button" onClick={onLoadMore} disabled={isLoadingMore}>
                    {isLoadingMore ? "Chargement..." : "Charger plus"}
                </button>
            )}
        </>
    );
}

export default function SurvivorsPage() {
    const [logs, setLogs] = useState<PublicLogDto[]>([]);
    const [offset, setOffset] = useState(0);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<LogCategory>("All");
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [error, setError] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const knownLogIds = useRef(new Set<number>());
    // Sur tablette et ordinateur, la liste tient dans l'écran et se feuillette page par page ;
    // sur mobile elle défile avec « Charger plus ».
    const paged = !useMediaQuery("(max-width: 767px)");
    const [fit, perPage] = useFitCount(PER_PAGE, ".survivors-log > li");
    const [page, setPage] = useState(0);

    const fetchLogs = useCallback(async (nextOffset: number, append: boolean) => {
        if (append) {
            setIsLoadingMore(true);
        } else {
            setIsLoading(true);
        }
        setError(false);

        try {
            const result = await loadLogs(nextOffset);
            for (const log of result.logs) {
                knownLogIds.current.add(log.id);
            }
            setLogs((current) => mergeLogs(current, result.logs));
            setOffset(nextOffset + result.count);
            setTotal(result.total);
        } catch {
            setError(true);
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        void fetchLogs(0, false);
    }, [fetchLogs]);

    useEffect(() => {
        const socket = new WebSocket(getWebSocketUrl());

        socket.addEventListener("message", (event: MessageEvent<string>) => {
            let payload: unknown;
            try {
                payload = JSON.parse(event.data);
            } catch {
                return;
            }

            if (!isRecord(payload) || payload.type !== "log") {
                return;
            }

            const log = parseLog(payload.data);
            if (!log || knownLogIds.current.has(log.id)) {
                return;
            }

            knownLogIds.current.add(log.id);
            setTotal((currentTotal) => currentTotal + 1);
            setAnnouncement(
                `Nouvelle entrée — ${logTypeLabels[log.type]} : ${displayLogMessage(log.message)}`,
            );
            setLogs((current) => mergeLogs(current, [log]));
        });

        return () => socket.close();
    }, []);

    const visibleLogs = filterLogs(logs, search, category);
    const filtering = search.trim() !== "" || category !== "All";
    // Sans filtre, le serveur donne le total ; avec un filtre, on ne compte que les entrées chargées.
    const count = filtering ? visibleLogs.length : Math.max(total, visibleLogs.length);
    const current = Math.min(page, Math.max(0, Math.ceil(count / perPage) - 1));
    const needed = (current + 1) * perPage;

    // La page affichée demande des entrées pas encore chargées : on charge la suite.
    useEffect(() => {
        if (paged && !filtering && needed > logs.length && offset < total && !isLoadingMore) {
            void fetchLogs(offset, true);
        }
    }, [paged, filtering, needed, logs.length, offset, total, isLoadingMore, fetchLogs]);

    if (isLoading) {
        return (
            <section className="survivors">
                <h1>Journal des survivants</h1>
                <LiveStatus announcement="" />
                <Loading label="Chargement..." />
            </section>
        );
    }

    if (error && logs.length === 0) {
        return (
            <section className="survivors">
                <h1>Journal des survivants</h1>
                <LiveStatus announcement="" />
                <p role="alert">Impossible de charger le journal.</p>
            </section>
        );
    }

    return (
        <section className="survivors">
            <h1>Journal des survivants</h1>
            <label className="survivors-search">
                Rechercher dans le journal...
                <input
                    className="field-control"
                    type="search"
                    placeholder="Rechercher dans le journal..."
                    value={search}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(0);
                    }}
                />
            </label>
            <fieldset className="survivors-filters">
                <legend className="visually-hidden">Filtrer les entrées du journal</legend>
                {categories.map((filter) => (
                    <button
                        key={filter}
                        type="button"
                        aria-pressed={category === filter}
                        onClick={() => {
                            setCategory(filter);
                            setPage(0);
                        }}
                    >
                        {categoryLabels[filter]}
                    </button>
                ))}
            </fieldset>
            {error && <p role="alert">Impossible de charger le journal.</p>}
            <SurvivorLogList
                logs={
                    paged
                        ? visibleLogs.slice(current * perPage, (current + 1) * perPage)
                        : visibleLogs
                }
                announcement={announcement}
                hasMore={!paged && offset < total}
                isLoadingMore={isLoadingMore}
                onLoadMore={() => void fetchLogs(offset, true)}
                listRef={fit}
            />
            {paged && count > 0 && (
                <Pagination
                    noun="Entrées"
                    total={count}
                    limit={perPage}
                    offset={current * perPage}
                    onChange={(next) => setPage(Math.floor(next / perPage))}
                />
            )}
        </section>
    );
}
