import { useState, type FormEvent } from "react";
import type { DecreeDto } from "../../../shared/dto/index.ts";
import { formatDate, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import Pagination from "../../components/Pagination.tsx";
import { useApi } from "../../useApi.ts";
import { useFitCount } from "../../useFitCount.ts";
import "../../assets/styles/admin-votes.css";

const DAY = 86_400_000;
// Votes affichés avant la mesure de l'écran, et sur tablette ou mobile (tous).
const ALL = 1000;

// Votes ouverts d'abord, puis les plus récents.
const recent = (list: DecreeDto[]) =>
    [...list].sort(
        (a, b) => Number(b.open) - Number(a.open) || b.expiration.localeCompare(a.expiration),
    );

export default function AdminVotesPage() {
    const decrees = useApi<DecreeDto[]>("/decrees");
    const action = useAdminAction(decrees.retry);
    const [draft, setDraft] = useState({ title: "", description: "", date: "", time: "" });
    // Sur ordinateur, la liste garde les votes qui tiennent sous le formulaire et se feuillette.
    const [fit, perPage] = useFitCount(ALL, "tbody tr", 1, "(max-width: 1023px)");
    const [page, setPage] = useState(0);

    const expiration = draft.date && draft.time ? new Date(`${draft.date}T${draft.time}`) : null;
    const daysLeft = expiration ? Math.ceil((expiration.getTime() - Date.now()) / DAY) : null;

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
                        expiration: new Date(
                            `${data.get("date")}T${data.get("time")}`,
                        ).toISOString(),
                    },
                }),
            "Impossible de créer le vote : la date de fin doit être dans le futur.",
        );
        if (created) {
            form.reset();
            setDraft({ title: "", description: "", date: "", time: "" });
        }
    }

    return (
        <section className="admin-page admin-votes admin-fit">
            <h1>Créer un vote</h1>
            <p className="admin-subtitle">
                Soumettre une proposition aux habitants · une voix par habitant
            </p>
            <div className="admin-votes-grid">
                <form
                    className="admin-plate admin-votes-form"
                    onSubmit={create}
                    onChange={(event) => {
                        const { name, value } = event.target as unknown as HTMLInputElement;
                        setDraft((current) => ({ ...current, [name]: value }));
                    }}
                >
                    <h2>Proposition</h2>
                    <Field label="Question" name="title" required maxLength={120} />
                    <Field
                        label="Description"
                        name="description"
                        multiline
                        required
                        maxLength={2000}
                    />
                    <div className="admin-votes-when">
                        <Field label="Clôture le" name="date" type="date" required />
                        <Field label="À" name="time" type="time" required />
                    </div>
                    <fieldset className="admin-votes-choices" aria-describedby="vote-choices-hint">
                        <legend>Choix proposés</legend>
                        <input
                            className="field-control"
                            value="Pour"
                            disabled
                            aria-label="Premier choix"
                        />
                        <input
                            className="field-control"
                            value="Contre"
                            disabled
                            aria-label="Second choix"
                        />
                        <p className="admin-votes-hint" id="vote-choices-hint">
                            Non modifiables : chaque vote se répond par Pour ou Contre.
                        </p>
                    </fieldset>
                    <Button type="submit">Publier le vote</Button>
                    {action.error && <Message variant="error">{action.error}</Message>}
                </form>
                <section className="admin-plate admin-votes-preview" aria-label="Aperçu habitant">
                    <h2>Aperçu habitant</h2>
                    <div className="admin-votes-card">
                        <div className="admin-screen admin-votes-image" aria-hidden="true" />
                        <h3>{draft.title || "N/A"}</h3>
                        <p className="admin-votes-meta">
                            <span className="admin-tag">EN COURS</span>
                            {daysLeft === null
                                ? "Clôture : N/A"
                                : `Clôture dans ${Math.max(daysLeft, 0)} jours`}
                        </p>
                        <p className="admin-votes-description">{draft.description || "N/A"}</p>
                        <div className="admin-votes-choices-preview">
                            <button type="button" className="admin-link" disabled>
                                Pour
                            </button>
                            <button type="button" className="admin-link" disabled>
                                Contre
                            </button>
                        </div>
                        <button type="button" className="admin-link admin-link-primary" disabled>
                            Valider mon vote
                        </button>
                    </div>
                </section>
                <section className="admin-plate admin-votes-list">
                    <h2>Votes existants</h2>
                    <Loaded state={decrees}>
                        {(list) =>
                            list.length === 0 ? (
                                <Message variant="empty">Aucun vote.</Message>
                            ) : (
                                <DecreeTable
                                    list={recent(list)}
                                    page={page}
                                    perPage={perPage}
                                    fit={fit}
                                    onPage={setPage}
                                    onClose={(decree) =>
                                        action.run(
                                            () =>
                                                api(`/decrees/${decree.id}`, {
                                                    method: "PATCH",
                                                    body: { open: false },
                                                }),
                                            "Impossible de clore ce vote.",
                                        )
                                    }
                                />
                            )
                        }
                    </Loaded>
                </section>
            </div>
        </section>
    );
}

// Votes existants : sur ordinateur, autant de lignes que la place en laisse, puis pagination.
function DecreeTable({
    list,
    page,
    perPage,
    fit,
    onPage,
    onClose,
}: {
    list: DecreeDto[];
    page: number;
    perPage: number;
    fit: (box: HTMLElement | null) => void;
    onPage: (page: number) => void;
    onClose: (decree: DecreeDto) => void;
}) {
    const current = Math.min(page, Math.max(0, Math.ceil(list.length / perPage) - 1));
    const shown = list.slice(current * perPage, (current + 1) * perPage);
    return (
        <>
            <div className="admin-fit-box" ref={fit}>
                <table>
                    <caption className="visually-hidden">Votes de la colonie</caption>
                    <thead>
                        <tr>
                            <th scope="col">Titre</th>
                            <th scope="col">Fin</th>
                            <th scope="col">Statut</th>
                            <th scope="col">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((decree) => (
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
                                            decree.open ? "admin-tag" : "admin-tag admin-tag-off"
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
                                            onClick={() => onClose(decree)}
                                        >
                                            Clore
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {list.length > perPage && (
                <Pagination
                    noun="Votes"
                    total={list.length}
                    limit={perPage}
                    offset={current * perPage}
                    onChange={(offset) => onPage(Math.floor(offset / perPage))}
                />
            )}
        </>
    );
}
