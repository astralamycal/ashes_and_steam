import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { EventDto } from "../../../shared/dto/index.ts";
import { eventTypes, useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import Button from "../../components/ui/Button.tsx";
import ConfirmDelete from "../../components/ui/ConfirmDelete.tsx";
import Field from "../../components/ui/Field.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import { useApi } from "../../hooks/useApi.ts";
import { useFitCount } from "../../hooks/useFitCount.ts";
import "../../assets/styles/admin-events.css";

// Valeur d'un champ datetime-local (heure locale) à partir d'une date ISO.
const toLocalInput = (iso: string) => {
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit" });
const month = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", { month: "short" }).replace(".", "").toUpperCase();
const time = (iso: string) =>
    new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export default function AdminEventsPage() {
    const events = useApi<EventDto[]>("/events");
    const action = useAdminAction(events.retry);
    const [toDelete, setToDelete] = useState<EventDto | null>(null);
    const [editing, setEditing] = useState<EventDto | null>(null);
    // Sur ordinateur, la liste garde les événements qui tiennent ; le calendrier montre le reste.
    const [fit, shown] = useFitCount(1000, ".admin-event-card");
    const next = events.data
        ?.filter((item) => new Date(item.date) >= new Date())
        .sort((a, b) => a.date.localeCompare(b.date))[0];

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const body = {
            title: data.get("title"),
            type: data.get("type"),
            date: new Date(String(data.get("date"))).toISOString(),
        };
        const saved = await action.run(
            () =>
                editing
                    ? api(`/admin/events/${editing.id}`, { method: "PATCH", body })
                    : api("/admin/events", { method: "POST", body }),
            editing ? "Impossible de modifier l'événement." : "Impossible de créer l'événement.",
        );
        if (saved) {
            form.reset();
            setEditing(null);
        }
    }

    return (
        <section className="admin-page admin-events admin-fit">
            <h1>Créer un événement</h1>
            <p className="admin-subtitle">
                Ajouter un événement au calendrier de rotation et au journal
            </p>
            <div className="admin-events-grid">
                <form
                    key={editing?.id ?? "new"}
                    className="admin-plate admin-events-form"
                    onSubmit={save}
                >
                    <h2>{editing ? "Modifier l'événement" : "Événement"}</h2>
                    <Field
                        label="Titre"
                        name="title"
                        required
                        maxLength={255}
                        defaultValue={editing?.title}
                    />
                    <div className="field">
                        <label className="field-label" htmlFor="event-type">
                            Type
                        </label>
                        <select
                            id="event-type"
                            name="type"
                            className="field-control"
                            required
                            defaultValue={editing?.type}
                        >
                            {Object.entries(eventTypes).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <Field
                        label="Date"
                        name="date"
                        type="datetime-local"
                        required
                        defaultValue={editing ? toLocalInput(editing.date) : undefined}
                    />
                    <div className="admin-events-actions">
                        <Button variant="secondary" type="reset" onClick={() => setEditing(null)}>
                            Annuler
                        </Button>
                        <Button type="submit">
                            {editing ? "Enregistrer" : "Ajouter au calendrier"}
                        </Button>
                    </div>
                    <p className="admin-events-next">
                        Prochain :{" "}
                        {next
                            ? `${day(next.date)} ${month(next.date)} · ${time(next.date)}`
                            : "N/A"}
                        <br />
                        {next?.title}
                    </p>
                </form>
                <section className="admin-plate admin-events-list">
                    <h2>Prochains événements</h2>
                    {action.error && <Message variant="error">{action.error}</Message>}
                    <div className="admin-fit-box" ref={fit}>
                        <Loaded state={events}>
                            {(list) => {
                                const upcoming = list
                                    .filter((item) => new Date(item.date) >= new Date())
                                    .sort((a, b) => a.date.localeCompare(b.date));
                                return upcoming.length === 0 ? (
                                    <Message variant="empty">Aucun événement à venir.</Message>
                                ) : (
                                    <ul>
                                        {upcoming.slice(0, shown).map((item) => (
                                            <li key={item.id} className="admin-event-card">
                                                <time
                                                    dateTime={item.date}
                                                    className="admin-screen admin-event-date"
                                                >
                                                    <strong>{day(item.date)}</strong>
                                                    <span>{month(item.date)}</span>
                                                </time>
                                                <div className="admin-event-info">
                                                    <p className="admin-event-title">
                                                        {item.title}
                                                    </p>
                                                    <p className="admin-event-time">
                                                        {time(item.date)}
                                                    </p>
                                                    <span
                                                        className={`admin-tag admin-event-${item.type.toLowerCase()}`}
                                                    >
                                                        {eventTypes[item.type]}
                                                    </span>
                                                </div>
                                                <div className="admin-event-buttons">
                                                    <Button
                                                        variant="secondary"
                                                        aria-label={`Modifier ${item.title}`}
                                                        onClick={() => setEditing(item)}
                                                    >
                                                        Éditer
                                                    </Button>
                                                    <Button
                                                        className="button-danger"
                                                        aria-label={`Supprimer ${item.title}`}
                                                        onClick={() => setToDelete(item)}
                                                    >
                                                        Supprimer
                                                    </Button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                );
                            }}
                        </Loaded>
                    </div>
                    <Link to="/rotation-calendar" className="admin-event-all">
                        Voir tout le calendrier ›
                    </Link>
                </section>
            </div>
            <ConfirmDelete
                target={toDelete?.title ?? null}
                onClose={() => setToDelete(null)}
                onConfirm={() =>
                    toDelete &&
                    action.run(
                        () => api(`/admin/events/${toDelete.id}`, { method: "DELETE" }),
                        "Impossible de supprimer cet événement.",
                    )
                }
            />
        </section>
    );
}
