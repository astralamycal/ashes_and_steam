import { useState, type FormEvent } from "react";
import type { EventDto } from "../../../shared/dto/index.ts";
import { eventTypes, formatDate, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import ConfirmDelete from "../../components/ConfirmDelete.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import { useApi } from "../../useApi.ts";
import "../../assets/styles/admin-events.css";

// Valeur d'un champ datetime-local (heure locale) à partir d'une date ISO.
const toLocalInput = (iso: string) => {
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function AdminEventsPage() {
    const events = useApi<EventDto[]>("/events");
    const action = useAdminAction(events.retry);
    const [toDelete, setToDelete] = useState<EventDto | null>(null);
    const [editing, setEditing] = useState<number | null>(null);

    async function save(event: FormEvent<HTMLFormElement>, id: number) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const saved = await action.run(
            () =>
                api(`/admin/events/${id}`, {
                    method: "PATCH",
                    body: {
                        title: data.get("title"),
                        type: data.get("type"),
                        date: new Date(String(data.get("date"))).toISOString(),
                    },
                }),
            "Impossible de modifier l'événement.",
        );
        if (saved) setEditing(null);
    }

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const created = await action.run(
            () =>
                api("/admin/events", {
                    method: "POST",
                    body: {
                        title: data.get("title"),
                        type: data.get("type"),
                        date: new Date(String(data.get("date"))).toISOString(),
                    },
                }),
            "Impossible de créer l'événement.",
        );
        if (created) form.reset();
    }

    return (
        <section className="admin-page admin-events">
            <h1>Créer un événement</h1>
            <p className="admin-subtitle">Ajouter un événement au calendrier de rotation</p>
            <div className="admin-events-grid">
                <form className="admin-plate admin-events-form" onSubmit={create}>
                    <h2>Événement</h2>
                    <Field label="Titre" name="title" required maxLength={255} />
                    <div className="field">
                        <label className="field-label" htmlFor="event-type">
                            Type
                        </label>
                        <select id="event-type" name="type" className="field-control" required>
                            {Object.entries(eventTypes).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <Field label="Date" name="date" type="datetime-local" required />
                    <Button type="submit">Créer l'événement</Button>
                </form>
                <section className="admin-plate">
                    <h2>Événements du calendrier</h2>
                    {action.error && <Message variant="error">{action.error}</Message>}
                    <Loaded state={events}>
                        {(list) =>
                            list.length === 0 ? (
                                <Message variant="empty">Aucun événement.</Message>
                            ) : (
                                <table>
                                    <caption>Événements du calendrier</caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Titre</th>
                                            <th scope="col">Type</th>
                                            <th scope="col">Date</th>
                                            <th scope="col">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {list.map((item) =>
                                            editing === item.id ? (
                                                <tr key={item.id}>
                                                    <td colSpan={4}>
                                                        <form
                                                            onSubmit={(event) =>
                                                                save(event, item.id)
                                                            }
                                                        >
                                                            <Field
                                                                label="Titre"
                                                                name="title"
                                                                defaultValue={item.title}
                                                                required
                                                                maxLength={255}
                                                            />
                                                            <div className="field">
                                                                <label
                                                                    className="field-label"
                                                                    htmlFor={`type-${item.id}`}
                                                                >
                                                                    Type
                                                                </label>
                                                                <select
                                                                    id={`type-${item.id}`}
                                                                    name="type"
                                                                    className="field-control"
                                                                    defaultValue={item.type}
                                                                >
                                                                    {Object.entries(eventTypes).map(
                                                                        ([value, label]) => (
                                                                            <option
                                                                                key={value}
                                                                                value={value}
                                                                            >
                                                                                {label}
                                                                            </option>
                                                                        ),
                                                                    )}
                                                                </select>
                                                            </div>
                                                            <Field
                                                                label="Date"
                                                                name="date"
                                                                type="datetime-local"
                                                                defaultValue={toLocalInput(
                                                                    item.date,
                                                                )}
                                                                required
                                                            />
                                                            <Button type="submit">
                                                                Enregistrer
                                                            </Button>
                                                            <Button
                                                                variant="secondary"
                                                                onClick={() => setEditing(null)}
                                                            >
                                                                Annuler
                                                            </Button>
                                                        </form>
                                                    </td>
                                                </tr>
                                            ) : (
                                                <tr key={item.id}>
                                                    <th scope="row">{item.title}</th>
                                                    <td>
                                                        <span
                                                            className={`admin-tag admin-event-${item.type.toLowerCase()}`}
                                                        >
                                                            {eventTypes[item.type]}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <time dateTime={item.date}>
                                                            {formatDate(item.date)}
                                                        </time>
                                                    </td>
                                                    <td>
                                                        <Button
                                                            variant="secondary"
                                                            aria-label={`Modifier ${item.title}`}
                                                            onClick={() => setEditing(item.id)}
                                                        >
                                                            Modifier
                                                        </Button>
                                                        <Button
                                                            className="button-danger"
                                                            aria-label={`Supprimer ${item.title}`}
                                                            onClick={() => setToDelete(item)}
                                                        >
                                                            Supprimer
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            )
                        }
                    </Loaded>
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
