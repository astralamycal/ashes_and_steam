import type { FormEvent } from "react";
import type { DecreeDto } from "../../../shared/dto/index.ts";
import { formatDate, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import { useApi } from "../../useApi.ts";
import "../../assets/styles/admin-votes.css";

export default function AdminVotesPage() {
    const decrees = useApi<DecreeDto[]>("/decrees");
    const action = useAdminAction(decrees.retry);

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const created = await action.run(
            () =>
                api("/decrees", {
                    method: "POST",
                    body: {
                        title: data.get("title"),
                        description: data.get("description"),
                        expiration: new Date(String(data.get("expiration"))).toISOString(),
                    },
                }),
            "Impossible de créer le vote : la date de fin doit être dans le futur.",
        );
        if (created) form.reset();
    }

    return (
        <section className="admin-page admin-votes">
            <h1>Créer un vote</h1>
            <div className="admin-votes-grid">
                <form className="admin-plate admin-votes-form" onSubmit={create}>
                    <h2>Proposition</h2>
                    <Field label="Titre" name="title" required maxLength={120} />
                    <Field
                        label="Description"
                        name="description"
                        multiline
                        required
                        maxLength={2000}
                    />
                    <Field label="Fin du vote" name="expiration" type="datetime-local" required />
                    <Button type="submit">Lancer le vote</Button>
                </form>
                <section className="admin-plate">
                    <h2>Votes existants</h2>
                    {action.error && <Message variant="error">{action.error}</Message>}
                    <Loaded state={decrees}>
                        {(list) =>
                            list.length === 0 ? (
                                <Message variant="empty">Aucun vote.</Message>
                            ) : (
                                <table>
                                    <caption>Votes de la colonie</caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Titre</th>
                                            <th scope="col">Fin</th>
                                            <th scope="col">Statut</th>
                                            <th scope="col">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {list.map((decree) => (
                                            <tr key={decree.id}>
                                                <th scope="row">{decree.title}</th>
                                                <td>
                                                    <time dateTime={decree.expiration}>
                                                        {formatDate(decree.expiration)}
                                                    </time>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            decree.open
                                                                ? "admin-tag"
                                                                : "admin-tag admin-tag-off"
                                                        }
                                                    >
                                                        {decree.open ? "Ouvert" : "Clos"}
                                                    </span>
                                                </td>
                                                <td>
                                                    {decree.open && (
                                                        <Button
                                                            variant="secondary"
                                                            aria-label={`Clore ${decree.title}`}
                                                            onClick={() =>
                                                                action.run(
                                                                    () =>
                                                                        api(
                                                                            `/decrees/${decree.id}`,
                                                                            {
                                                                                method: "PATCH",
                                                                                body: {
                                                                                    open: false,
                                                                                },
                                                                            },
                                                                        ),
                                                                    "Impossible de clore ce vote.",
                                                                )
                                                            }
                                                        >
                                                            Clore
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        }
                    </Loaded>
                </section>
            </div>
        </section>
    );
}
