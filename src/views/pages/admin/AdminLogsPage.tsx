import { useState } from "react";
import { type LogEntry, formatDate } from "../../adminApi.ts";
import Loaded from "../../components/Loaded.tsx";
import Pagination from "../../components/Pagination.tsx";
import { useApi } from "../../useApi.ts";

const LIMIT = 50;
const levels = { INFO: "Info", WARNING: "Avertissement", ERROR: "Erreur" } as const;

export default function AdminLogsPage() {
    const [offset, setOffset] = useState(0);
    const [level, setLevel] = useState("");
    const logs = useApi<{ logs: LogEntry[]; total: number }>(
        `/logs?limit=${LIMIT}&offset=${offset}`,
    );

    return (
        <section>
            <h1>Logs</h1>
            <p>Journal des actions, du plus récent au plus ancien.</p>
            <label>
                Niveau{" "}
                <select value={level} onChange={(event) => setLevel(event.target.value)}>
                    <option value="">Tous</option>
                    {Object.entries(levels).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>
            <Loaded state={logs}>
                {({ logs: entries, total }) => (
                    <>
                        <table>
                            <caption>
                                Journal de la colonie (filtre appliqué à la page affichée)
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">Date</th>
                                    <th scope="col">Niveau</th>
                                    <th scope="col">Message</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entries
                                    .filter((entry) => !level || entry.type === level)
                                    .map((entry) => (
                                        <tr key={entry.id}>
                                            <td>
                                                <time dateTime={entry.createdAt}>
                                                    {formatDate(entry.createdAt)}
                                                </time>
                                            </td>
                                            <td>{levels[entry.type]}</td>
                                            <td>{entry.message}</td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                        <Pagination
                            total={total}
                            limit={LIMIT}
                            offset={offset}
                            onChange={setOffset}
                        />
                    </>
                )}
            </Loaded>
        </section>
    );
}
