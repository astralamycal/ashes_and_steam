import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import { dayKey, groupByDay, loadLabels, noteDay, parseDay, type ShiftNote } from "../calendar.ts";
import Button from "../components/Button.tsx";
import CalendarGrid from "../components/CalendarGrid.tsx";
import ConfirmDelete from "../components/ConfirmDelete.tsx";
import DayDetail from "../components/DayDetail.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { useApi } from "../useApi.ts";
import type { EventDto } from "../../shared/dto/index.ts";
import "../assets/styles/calendar.css";

export default function RotationCalendarPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const [params] = useSearchParams();
    const [selected, setSelected] = useState(() => parseDay(params.get("date"), new Date()));
    const [toDelete, setToDelete] = useState<ShiftNote | null>(null);
    const events = useApi<EventDto[]>("/events");
    const entries = useApi<ShiftNote[]>(connected ? "/entries" : null);
    const action = useAdminAction(entries.retry);

    const month = selected.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    const shiftMonth = (step: number) =>
        setSelected(new Date(selected.getFullYear(), selected.getMonth() + step, 1));

    return (
        <section className="rotation-calendar">
            <h1>Calendrier de rotation</h1>
            <Loaded state={events}>
                {(list) => {
                    const days = groupByDay(list);
                    return (
                        <>
                            <div className="calendar-nav">
                                <h2>{month}</h2>
                                <Button variant="secondary" onClick={() => shiftMonth(-1)}>
                                    Mois précédent
                                </Button>
                                <Button variant="secondary" onClick={() => shiftMonth(1)}>
                                    Mois suivant
                                </Button>
                            </div>
                            <CalendarGrid selected={selected} days={days} onSelect={setSelected} />
                            <ul className="calendar-legend" aria-label="Légende">
                                <li>{loadLabels.busy} (3 événements et plus)</li>
                                <li>{loadLabels.medium} (2 événements)</li>
                                <li>{loadLabels.calm} (0 ou 1 événement)</li>
                            </ul>
                            <DayDetail
                                day={selected}
                                events={days.get(dayKey(selected)) ?? []}
                                connected={connected}
                                notes={entries.data?.filter(
                                    (note) => noteDay(note) === dayKey(selected),
                                )}
                                onDelete={setToDelete}
                            />
                        </>
                    );
                }}
            </Loaded>
            {connected && entries.error && (
                <Message variant="error">
                    Impossible de charger vos notes de quart.{" "}
                    <Button variant="secondary" onClick={entries.retry}>
                        Réessayer
                    </Button>
                </Message>
            )}
            {action.error && <Message variant="error">{action.error}</Message>}
            <ConfirmDelete
                target={toDelete && `la note du ${toDelete.shift === "MATIN" ? "matin" : "soir"}`}
                onClose={() => setToDelete(null)}
                onConfirm={() =>
                    toDelete &&
                    action.run(
                        () => api(`/entries/${toDelete.id}`, { method: "DELETE" }),
                        "Impossible de supprimer la note.",
                    )
                }
            />
        </section>
    );
}
