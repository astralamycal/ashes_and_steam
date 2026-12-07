import { useState, type FormEvent } from "react";
import { type CalendarEvent, eventTypes, formatDate, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import ConfirmDelete from "../../components/ConfirmDelete.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import { useApi } from "../../useApi.ts";

export default function AdminEventsPage() {
    const events = useApi<CalendarEvent[]>("/events");
    const action = useAdminAction(events.retry);
    const [toDelete, setToDelete] = useState<CalendarEvent | null>(null);

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const created = await action.run(
            () =>
                api("/events", {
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
        <section>
            <h1>Événements</h1>
            <form onSubmit={create}>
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
                                {list.map((item) => (
                                    <tr key={item.id}>
                                        <th scope="row">{item.title}</th>
                                        <td>{eventTypes[item.type]}</td>
                                        <td>
                                            <time dateTime={item.date}>
                                                {formatDate(item.date)}
                                            </time>
                                        </td>
                                        <td>
                                            <Button
                                                className="button-danger"
                                                aria-label={`Supprimer ${item.title}`}
                                                onClick={() => setToDelete(item)}
                                            >
                                                Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )
                }
            </Loaded>
            <ConfirmDelete
                target={toDelete?.title ?? null}
                onClose={() => setToDelete(null)}
                onConfirm={() =>
                    toDelete &&
                    action.run(
                        () => api(`/events/${toDelete.id}`, { method: "DELETE" }),
                        "Impossible de supprimer cet événement.",
                    )
                }
            />
        </section>
    );
}
