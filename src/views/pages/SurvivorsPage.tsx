import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.ts";

const pageSize = 50;
const logTypes = ["INFO", "WARNING", "ERROR"] as const;
const categories = ["All", "Events", "Market", "Votes"] as const;

const categoryLabels: Record<LogCategory, string> = {
    All: "Tout",
    Events: "Événements",
    Market: "Marché",
    Votes: "Votes",
};

export type SurvivorLog = {
    id: number;
    type: (typeof logTypes)[number];
    message: string;
    createdAt: string;
};

export type LogCategory = (typeof categories)[number];

type LogResponse = {
    logs: SurvivorLog[];
    total: number;
    count: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

export function parseLog(value: unknown): SurvivorLog | null {
    if (
        !isRecord(value) ||
        typeof value.id !== "number" ||
        !Number.isSafeInteger(value.id) ||
        !logTypes.includes(value.type as SurvivorLog["type"]) ||
        typeof value.message !== "string"
    ) {
        return null;
    }

    const timestamp = value.createdAt ?? value.created_at;
    if (typeof timestamp !== "string" || Number.isNaN(Date.parse(timestamp))) {
        return null;
    }

    return {
        id: value.id,
        type: value.type as SurvivorLog["type"],
        message: value.message,
        createdAt: new Date(timestamp).toISOString(),
    };
}

export function mergeLogs(current: SurvivorLog[], incoming: SurvivorLog[]): SurvivorLog[] {
    const byId = new Map(current.map((log) => [log.id, log]));
    for (const log of incoming) {
        byId.set(log.id, log);
    }

    return [...byId.values()].sort(
        (left, right) =>
            Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id - left.id,
    );
}

function matchesCategory(log: SurvivorLog, category: LogCategory): boolean {
    if (category === "All") {
        return true;
    }

    const text = `${log.type} ${log.message}`.toLowerCase();
    const patterns: Record<Exclude<LogCategory, "All">, RegExp> = {
        Events: /\b(event|shift|maintenance|alert|air|colony)\b/,
        Market: /\b(market|product|cart|purchase|payment|wallet|stock|copper)\b/,
        Votes: /\b(vote|voting|decree|ballot)\b/,
    };

    return patterns[category].test(text);
}

export function filterLogs(
    logs: SurvivorLog[],
    query: string,
    category: LogCategory,
): SurvivorLog[] {
    const normalizedQuery = query.trim().toLowerCase();

    return logs.filter(
        (log) =>
            matchesCategory(log, category) &&
            (!normalizedQuery ||
                `${log.type} ${log.message}`.toLowerCase().includes(normalizedQuery)),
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
        logs: response.logs.map(parseLog).filter((log): log is SurvivorLog => log !== null),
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
    return <p aria-live="polite">En direct - mise à jour automatique. {announcement}</p>;
}

export function SurvivorLogList({
    logs,
    announcement,
    hasMore,
    isLoadingMore,
    onLoadMore,
}: {
    logs: SurvivorLog[];
    announcement: string;
    hasMore: boolean;
    isLoadingMore: boolean;
    onLoadMore: () => void;
}) {
    return (
        <>
            <LiveStatus announcement={announcement} />
            {logs.length === 0 ? (
                <p>Aucune entrée de journal trouvée.</p>
            ) : (
                <ul>
                    {logs.map((log) => (
                        <li key={log.id}>
                            <article>
                                <time dateTime={log.createdAt}>
                                    {new Date(log.createdAt).toLocaleString("fr-FR")}
                                </time>
                                <p>
                                    <strong>{log.type}</strong>
                                </p>
                                <h2>{log.message.split(/[.!?]/, 1)[0] || log.message}</h2>
                                <p>{log.message}</p>
                            </article>
                        </li>
                    ))}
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
    const [logs, setLogs] = useState<SurvivorLog[]>([]);
    const [offset, setOffset] = useState(0);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<LogCategory>("All");
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [error, setError] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const knownLogIds = useRef(new Set<number>());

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
            setAnnouncement(`Nouveau journal ${log.type} : ${log.message}`);
            setLogs((current) => mergeLogs(current, [log]));
        });

        return () => socket.close();
    }, []);

    if (isLoading) {
        return (
            <section>
                <h1>Journal des survivants</h1>
                <LiveStatus announcement="" />
                <p role="status">Chargement...</p>
            </section>
        );
    }

    if (error && logs.length === 0) {
        return (
            <section>
                <h1>Journal des survivants</h1>
                <LiveStatus announcement="" />
                <p role="alert">Impossible de charger le journal.</p>
            </section>
        );
    }

    const visibleLogs = filterLogs(logs, search, category);

    return (
        <section>
            <h1>Journal des survivants</h1>
            <label>
                Rechercher dans le journal...
                <input
                    type="search"
                    placeholder="Rechercher dans le journal..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
            </label>
            <fieldset>
                <legend>Filtrer les entrées du journal</legend>
                {categories.map((filter) => (
                    <button
                        key={filter}
                        type="button"
                        aria-pressed={category === filter}
                        onClick={() => setCategory(filter)}
                    >
                        {categoryLabels[filter]}
                    </button>
                ))}
            </fieldset>
            {error && <p role="alert">Impossible de charger le journal.</p>}
            <SurvivorLogList
                logs={visibleLogs}
                announcement={announcement}
                hasMore={offset < total}
                isLoadingMore={isLoadingMore}
                onLoadMore={() => void fetchLogs(offset, true)}
            />
        </section>
    );
}
