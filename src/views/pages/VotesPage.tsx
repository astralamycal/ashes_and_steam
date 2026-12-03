import { Link } from "react-router";
import Card from "../components/Card.tsx";
import Message from "../components/Message.tsx";
import { decrees, type Decree } from "../mocks/votes.ts";

function linkLabel({ open, myVote }: Decree) {
    if (!open) return "Results";
    return myVote === null ? "Vote" : "Already voted";
}

export function DecreeList({ title, items }: { title: string; items: Decree[] }) {
    return (
        <section>
            <h2>{title}</h2>
            {items.length === 0 ? (
                <Message variant="empty">No votes here.</Message>
            ) : (
                <ul className="vote-list">
                    {items.map((decree) => (
                        <li key={decree.id}>
                            <Card
                                title={decree.title}
                                actions={
                                    <Link
                                        to={`/votes/${decree.id}`}
                                        aria-label={`${linkLabel(decree)}: ${decree.title}`}
                                    >
                                        {linkLabel(decree)}
                                    </Link>
                                }
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default function VotesPage() {
    return (
        <section className="votes">
            <h1>Votes</h1>
            <DecreeList title="Open" items={decrees.filter((decree) => decree.open)} />
            <DecreeList title="Closed" items={decrees.filter((decree) => !decree.open)} />
        </section>
    );
}
