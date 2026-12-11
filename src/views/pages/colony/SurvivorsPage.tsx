import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicLogDto } from "../../../shared/dto/index.ts";
import Loading from "../../components/ui/Loading.tsx";
import Pagination from "../../components/ui/Pagination.tsx";
import { useFitCount } from "../../hooks/useFitCount.ts";
import { useMediaQuery } from "../../hooks/useMediaQuery.ts";
import {
    categories,
    logTypeLabels,
    type LogCategory,
    displayLogMessage,
    isRecord,
    parseLog,
    mergeLogs,
    filterLogs,
    loadLogs,
} from "./survivorLogs.ts";
import { LiveStatus, SurvivorLogList } from "./SurvivorLogList.tsx";
import "../../assets/styles/survivors.css";

// Entrées par page avant la mesure de l'écran.
const PER_PAGE = 6;

const categoryLabels: Record<LogCategory, string> = {
    All: "Tout",
    Events: "Événements",
    Market: "Marché",
    Votes: "Votes",
    Alerts: "Alertes",
    Survivors: "Survivants",
};

function getWebSocketUrl(): string {
    const url = new URL("/ws", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    return url.toString();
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
