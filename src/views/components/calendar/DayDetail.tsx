import type { ReactNode } from "react";
import { Link } from "react-router";
import { eventTypes } from "../../api/adminApi.ts";
import {
    countLabel,
    dayKey,
    loadLabels,
    loadLevel,
    longDay,
    shifts,
    type Shift,
    type ShiftNote,
} from "../../utils/calendar.ts";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Message from "../ui/Message.tsx";
import type { EventDto } from "../../../shared/dto/index.ts";

const time = (iso: string) =>
    new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

type DayDetailProps = {
    day: Date;
    events: EventDto[];
    connected: boolean;
    // Notes du compte pour ce jour ; `undefined` tant qu'elles se chargent.
    notes?: ShiftNote[];
    onDelete: (note: ShiftNote) => void;
    // Lien « Retour au calendrier », placé sous les événements.
    back?: ReactNode;
};

function ShiftCard({
    day,
    shift,
    note,
    onDelete,
}: {
    day: Date;
    shift: Shift;
    note?: ShiftNote;
    onDelete: (note: ShiftNote) => void;
}) {
    return (
        <Card
            title={shifts[shift]}
            actions={
                note ? (
                    <>
                        <Link to={`/rotation-calendar/note/${note.id}`}>Modifier</Link>
                        <Button variant="secondary" onClick={() => onDelete(note)}>
                            Supprimer
                        </Button>
                    </>
                ) : (
                    <Link to={`/rotation-calendar/note?date=${dayKey(day)}&shift=${shift}`}>
                        Ajouter une note
                    </Link>
                )
            }
        >
            <p>{note ? note.notes : "Aucune note pour ce quart."}</p>
        </Card>
    );
}

export default function DayDetail({
    day,
    events,
    connected,
    notes,
    onDelete,
    back,
}: DayDetailProps) {
    return (
        <section className="day-detail" aria-labelledby="day-title">
            <h2 id="day-title">{longDay(day)}</h2>
            <p className="day-detail-load">
                {loadLabels[loadLevel(events.length)]} · {countLabel(events.length)}
            </p>

            <div className="day-detail-events">
                <h3>Événements</h3>
                {events.length === 0 ? (
                    <Message variant="empty">Aucun événement ce jour-là.</Message>
                ) : (
                    <ul className="day-events">
                        {events.map((event) => (
                            <li key={event.id}>
                                <Card title={event.title}>
                                    <p>
                                        <time dateTime={event.date}>{time(event.date)}</time> ·{" "}
                                        {eventTypes[event.type]}
                                    </p>
                                </Card>
                            </li>
                        ))}
                    </ul>
                )}
                {back && <p className="day-detail-back">{back}</p>}
            </div>

            <div className="day-detail-notes">
                <h3>Notes de quart</h3>
                {!connected ? (
                    <p className="day-detail-login">
                        <Link to="/login">Se connecter pour voir vos notes de quart</Link>
                    </p>
                ) : (
                    notes &&
                    (Object.keys(shifts) as Shift[]).map((shift) => (
                        <ShiftCard
                            key={shift}
                            day={day}
                            shift={shift}
                            note={notes.find((note) => note.shift === shift)}
                            onDelete={onDelete}
                        />
                    ))
                )}
            </div>
        </section>
    );
}
