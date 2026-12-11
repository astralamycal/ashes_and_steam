import type { Ref } from "react";
import type { PublicLogDto } from "../../shared/dto/index.ts";
import { logTypeLabels, displayLogMessage } from "../pages/survivorLogs.ts";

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
