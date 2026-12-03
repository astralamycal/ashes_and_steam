import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import Button from "../components/Button.tsx";
import { decrees, type Decree } from "../mocks/votes.ts";
import ErrorPage from "./ErrorPage.tsx";

function Results({ yes, no }: Decree) {
    const total = yes + no;
    if (total === 0) return <p>No votes were cast.</p>;

    const percent = Math.round((yes / total) * 100);
    const rows = [
        { label: "For", value: percent },
        { label: "Against", value: 100 - percent },
    ];

    return (
        <>
            {rows.map(({ label, value }) => (
                <p key={label}>
                    <label>
                        {label} · {value}% <meter min={0} max={100} value={value} />
                    </label>
                </p>
            ))}
            <p>{yes > no ? "Proposal adopted." : "Proposal rejected."}</p>
        </>
    );
}

function Ballot({ decree }: { decree: Decree }) {
    const [myVote, setMyVote] = useState(decree.myVote);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const vote = new FormData(event.currentTarget).get("vote") === "for";
        // Écrit dans la donnée fictive : un seul vote tant que le site n'est pas rechargé.
        decree.myVote = vote;
        setMyVote(vote);
    }

    return (
        <>
            <h2>{myVote === null ? "Not voted yet" : "Already voted"}</h2>
            {myVote === null && (
                <form className="vote-form" onSubmit={submit}>
                    <fieldset>
                        <legend>For or against?</legend>
                        <label>
                            <input type="radio" name="vote" value="for" required /> For
                        </label>
                        <label>
                            <input type="radio" name="vote" value="against" /> Against
                        </label>
                    </fieldset>
                    <Button type="submit">Confirm</Button>
                </form>
            )}
            {/* Toujours présent, pour que le lecteur d'écran annonce le vote. */}
            <p role="status">{myVote !== null && `You voted ${myVote ? "for" : "against"}.`}</p>
        </>
    );
}

export default function VotePage() {
    const { id } = useParams();
    const decree = decrees.find((item) => String(item.id) === id);

    if (!decree) return <ErrorPage />;

    return (
        <article className="vote">
            <h1>{decree.title}</h1>
            <p>{decree.description}</p>
            {decree.open ? (
                // La clé repart de zéro quand on passe d'un vote à un autre.
                <Ballot key={decree.id} decree={decree} />
            ) : (
                <>
                    <h2>Vote closed</h2>
                    <Results {...decree} />
                </>
            )}
            <p>One voice per resident.</p>
            <p>
                <Link to="/votes">Back to the votes</Link>
            </p>
        </article>
    );
}
