import { useOutletContext, Link } from "react-router";
import { type DecreeDto, type UserVoteDto } from "../../shared/dto/index.ts";
import Card from "../components/Card.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { useApi } from "../useApi.ts";
import "../assets/styles/votes.css";

// `/me` ne renvoie plus les votes depuis les DTO : on les lit dans l'export du compte.
export type MyVotes = { votes: UserVoteDto[] };

// Le serveur garde `open` à vrai après la date de fin : on compare aussi la date.
export const isOpen = ({ open, expiration }: DecreeDto) =>
    open && new Date(expiration) > new Date();

function linkLabel(decree: DecreeDto, voted: boolean) {
    if (!isOpen(decree)) return "Résultats";
    return voted ? "Déjà voté" : "Voter";
}

export function DecreeList({
    title,
    items,
    votedIds = [],
}: {
    title: string;
    items: DecreeDto[];
    votedIds?: number[];
}) {
    return (
        <section className="vote-group">
            <h2>{title}</h2>
            {items.length === 0 ? (
                <Message variant="empty">Aucun vote ici.</Message>
            ) : (
                <ul className="vote-list">
                    {items.map((decree) => {
                        const label = linkLabel(decree, votedIds.includes(decree.id));
                        return (
                            <li key={decree.id}>
                                <Card
                                    title={decree.title}
                                    actions={
                                        <Link
                                            to={`/votes/${decree.id}`}
                                            aria-label={`${label} : ${decree.title}`}
                                        >
                                            {label}
                                        </Link>
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

export default function VotesPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const decrees = useApi<DecreeDto[]>("/decrees");
    const me = useApi<MyVotes>(connected ? "/me/export" : null);
    const votedIds = me.data?.votes.map((item) => item.decreeId);

    return (
        <section className="votes">
            <h1>Les votes</h1>
            <Loaded state={decrees}>
                {(list) => (
                    <>
                        <DecreeList
                            title="En cours"
                            items={list.filter(isOpen)}
                            votedIds={votedIds}
                        />
                        <DecreeList
                            title="Terminés"
                            items={list.filter((decree) => !isOpen(decree))}
                            votedIds={votedIds}
                        />
                    </>
                )}
            </Loaded>
        </section>
    );
}
