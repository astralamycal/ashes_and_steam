import { useState, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { adminErrorMessage } from "../../api/adminApi.ts";
import { api, ApiClientError } from "../../api/api.ts";
import Button from "../../components/ui/Button.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { useApi } from "../../hooks/useApi.ts";
import ErrorPage from "../ErrorPage.tsx";
import { isOpen, type MyVotes } from "./VotesPage.tsx";
import type { DecreeDto, VoteSummaryDto } from "../../../shared/dto/index.ts";
import "../../assets/styles/votes.css";

// Le serveur répond en anglais : on affiche un message français selon le code d'erreur.
export function voteErrorMessage(error: unknown) {
    if (error instanceof ApiClientError) {
        if (error.code === "ALREADY_VOTED") return "Vous avez déjà voté pour ce décret.";
        if (error.code === "DECREE_CLOSED") return "Ce vote est clos.";
    }
    return adminErrorMessage(error, "Impossible d'enregistrer votre vote.");
}

export function Results({ yes, no, closed }: { yes: number; no: number; closed: boolean }) {
    const total = yes + no;
    if (total === 0) return <p className="vote-outcome">Aucun vote enregistré.</p>;

    const percent = Math.round((yes / total) * 100);
    const rows = [
        { label: "Pour", count: yes, value: percent },
        { label: "Contre", count: no, value: 100 - percent },
    ];

    return (
        <>
            {rows.map(({ label, count, value }) => (
                <p key={label} className="vote-result">
                    <label>
                        {`${label} · ${count} voix · ${value} %`}{" "}
                        <meter min={0} max={100} value={value} />
                    </label>
                </p>
            ))}
            {closed && (
                <p className="vote-outcome">
                    {yes > no ? "Proposition adoptée." : "Proposition rejetée."}
                </p>
            )}
        </>
    );
}

type ViewProps = {
    decree: DecreeDto;
    summary: VoteSummaryDto;
    connected: boolean;
    myVote: boolean | null;
    error?: string;
    pending?: boolean;
    onVote: (vote: boolean) => void;
};

function Ballot({
    connected,
    myVote,
    error,
    pending,
    onVote,
}: Omit<ViewProps, "decree" | "summary">) {
    if (!connected) {
        return (
            <p className="vote-login">
                <Link to="/login">Se connecter pour voter</Link>
            </p>
        );
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onVote(new FormData(event.currentTarget).get("vote") === "for");
    }

    const voted = myVote !== null;
    return (
        <>
            <h2>{voted ? "Déjà voté" : "Pas encore voté"}</h2>
            <form className="vote-form" onSubmit={submit}>
                <fieldset disabled={voted || pending}>
                    <legend>Pour ou contre ?</legend>
                    <label>
                        <input
                            type="radio"
                            name="vote"
                            value="for"
                            defaultChecked={myVote === true}
                            required
                        />{" "}
                        Pour
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="vote"
                            value="against"
                            defaultChecked={myVote === false}
                        />{" "}
                        Contre
                    </label>
                </fieldset>
                <Button type="submit" disabled={voted || pending}>
                    Valider
                </Button>
            </form>
            {/* Toujours présent, pour que le lecteur d'écran annonce le vote. */}
            <p role="status">{voted && `Vous avez voté ${myVote ? "pour" : "contre"}.`}</p>
            {error && <Message variant="error">{error}</Message>}
        </>
    );
}

export function VoteView(props: ViewProps) {
    const { decree, summary } = props;
    const open = isOpen(decree);

    return (
        <article className="vote">
            <h1>{decree.title}</h1>
            <p className="vote-description">{decree.description}</p>
            <div className="vote-illustration" aria-hidden="true" />
            <div className="vote-panel">
                {open ? <Ballot {...props} /> : <h2>Vote clos</h2>}
                <Results yes={summary.yes} no={summary.no} closed={!open} />
            </div>
            <p className="vote-note">Une voix par habitant.</p>
            <p className="vote-back">
                <Link to="/votes">Retour aux votes</Link>
            </p>
        </article>
    );
}

export default function VotePage() {
    const { id } = useParams();
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const decree = useApi<DecreeDto>(`/decrees/${id}`);
    const summary = useApi<VoteSummaryDto>(`/decrees/${id}/votes`);
    const me = useApi<MyVotes>(connected ? "/me/export" : null);
    const [cast, setCast] = useState<{ summary: VoteSummaryDto; vote: boolean }>();
    const [error, setError] = useState<string>();
    const [pending, setPending] = useState(false);

    if (decree.error?.status === 404 || decree.error?.status === 400) return <ErrorPage />;

    async function onVote(vote: boolean) {
        setError(undefined);
        setPending(true);
        try {
            setCast({
                summary: await api<VoteSummaryDto>(`/decrees/${id}/votes`, {
                    method: "POST",
                    body: { vote },
                }),
                vote,
            });
        } catch (caught) {
            setError(voteErrorMessage(caught));
            // Un 409 « déjà voté » ou « clos » : on recharge pour afficher l'état réel.
            me.retry();
            summary.retry();
            decree.retry();
        } finally {
            setPending(false);
        }
    }

    const state = {
        data:
            decree.data && summary.data
                ? { decree: decree.data, summary: summary.data }
                : undefined,
        error: decree.error ?? summary.error ?? me.error,
        loading: decree.loading || summary.loading || me.loading,
        retry: () => {
            decree.retry();
            summary.retry();
            me.retry();
        },
    };

    return (
        <Loaded state={state}>
            {(data) => (
                <VoteView
                    decree={data.decree}
                    summary={cast?.summary ?? data.summary}
                    connected={connected}
                    myVote={
                        cast?.vote ??
                        me.data?.votes.find((item) => item.decreeId === data.decree.id)?.vote ??
                        null
                    }
                    error={error}
                    pending={pending}
                    onVote={onVote}
                />
            )}
        </Loaded>
    );
}
