import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router";
import { useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import {
    dayKey,
    groupByDay,
    loadLabels,
    noteDay,
    parseDay,
    type ShiftNote,
} from "../../utils/calendar.ts";
import Button from "../../components/ui/Button.tsx";
import CalendarGrid from "../../components/calendar/CalendarGrid.tsx";
import ConfirmDelete from "../../components/ui/ConfirmDelete.tsx";
import DayDetail from "../../components/calendar/DayDetail.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { useApi } from "../../hooks/useApi.ts";
import type { EventDto } from "../../../shared/dto/index.ts";
import "../../assets/styles/calendar.css";

export default function RotationCalendarPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const [params, setParams] = useSearchParams();
    // `?day=` ouvre le détail d'un jour (écran séparé de la maquette), `?date=` garde le mois affiché.
    const openDay = params.get("day");
    const [selected, setSelected] = useState(() =>
        parseDay(openDay ?? params.get("date"), new Date()),
    );
    const [toDelete, setToDelete] = useState<ShiftNote | null>(null);
    const events = useApi<EventDto[]>("/events");
    const entries = useApi<ShiftNote[]>(connected ? "/entries" : null);
    const action = useAdminAction(entries.retry);

    const monthName = selected.toLocaleDateString("fr-FR", { month: "long" });
    const shiftMonth = (step: number) =>
        setSelected(new Date(selected.getFullYear(), selected.getMonth() + step, 1));
    const open = (date: Date) => {
        setSelected(date);
        setParams({ day: dayKey(date) });
    };

    return (
        <section className="rotation-calendar">
            <h1>Calendrier de rotation</h1>
            <Loaded state={events}>
                {(list) => {
                    const days = groupByDay(list);
                    if (openDay) {
                        return (
                            <DayDetail
                                day={selected}
                                events={days.get(dayKey(selected)) ?? []}
                                connected={connected}
                                notes={entries.data?.filter(
                                    (note) => noteDay(note) === dayKey(selected),
                                )}
                                onDelete={setToDelete}
                                back={
                                    <Link to={`/rotation-calendar?date=${dayKey(selected)}`}>
                                        Retour au calendrier
                                    </Link>
                                }
                            />
                        );
                    }
                    return (
                        <>
                            <div className="calendar-nav">
                                <h2>
                                    {monthName}
                                    <span className="visually-hidden">
                                        {" "}
                                        {selected.getFullYear()}
                                    </span>
                                </h2>
                                <Button variant="secondary" onClick={() => shiftMonth(-1)}>
                                    Mois précédent
                                </Button>
                                <Button variant="secondary" onClick={() => shiftMonth(1)}>
                                    Mois suivant
                                </Button>
                            </div>
                            <CalendarGrid
                                selected={selected}
                                days={days}
                                onSelect={setSelected}
                                onOpen={open}
                            />
                            <ul className="calendar-legend" aria-label="Légende">
                                <li>{loadLabels.busy} (3 événements et +)</li>
                                <li>{loadLabels.medium}</li>
                                <li>{loadLabels.calm}</li>
                            </ul>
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
