import { useState, type FormEvent } from "react";
import { createMessageSchema } from "../../shared/schemas/message.schema.ts";
import { ApiClientError, api } from "../api.ts";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import { useApi } from "../useApi.ts";
import { useSocket } from "../useSocket.ts";
import type { MessageDto } from "../../shared/dto/index.ts";
import "../assets/styles/telegraph.css";

type History = { messages: MessageDto[]; total: number };

const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

function sendErrorMessage(error: unknown) {
    if (error instanceof ApiClientError) {
        if (error.status === 401 || error.status === 403) {
            return "Vous n'avez pas les droits pour écrire ici.";
        }
        if (error.code === "NETWORK_ERROR")
            return "Serveur injoignable. Réessayez dans un instant.";
    }
    return "Impossible d'envoyer le message.";
}

export default function ShadowTelegraphPage() {
    const history = useApi<History>("/messages");
    const me = useApi<{ user: { id: number } }>("/auth/me");
    const [live, setLive] = useState<MessageDto[]>([]);
    const [content, setContent] = useState("");
    const [error, setError] = useState<string>();
    const [pending, setPending] = useState(false);

    function receive(message: MessageDto) {
        setLive((current) => [...current, message]);
    }
    useSocket<MessageDto>("message", receive);

    async function send(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const parsed = createMessageSchema.safeParse({ content });
        if (!parsed.success) {
            setError("Écrivez un message (5 000 caractères maximum).");
            return;
        }

        setError(undefined);
        setPending(true);
        try {
            receive(await api<MessageDto>("/messages", { method: "POST", body: parsed.data }));
            setContent("");
        } catch (caught) {
            setError(sendErrorMessage(caught));
        } finally {
            setPending(false);
        }
    }

    return (
        <section className="telegraph">
            <header className="telegraph-header">
                <h1>Télégraphe de l'ombre</h1>
                <p>Réservé aux éditeurs et aux admins.</p>
            </header>

            <Loaded state={history}>
                {({ messages }) => {
                    // L'API renvoie les plus récents d'abord ; un message peut arriver deux fois
                    // (réponse à l'envoi puis diffusion), on ne le garde qu'une fois.
                    const all = new Map<number, MessageDto>();
                    for (const message of [...messages].reverse().concat(live)) {
                        all.set(message.id, message);
                    }

                    return (
                        <div
                            className="telegraph-log"
                            role="log"
                            aria-live="polite"
                            aria-label="Messages du télégraphe"
                        >
                            {all.size === 0 && (
                                <Message variant="empty">Aucun message pour l'instant.</Message>
                            )}
                            <ul className="telegraph-messages">
                                {[...all.values()].map((message) => {
                                    const mine = message.sender.id === me.data?.user.id;
                                    return (
                                        <li
                                            key={message.id}
                                            className={
                                                mine
                                                    ? "telegraph-message telegraph-message-mine"
                                                    : "telegraph-message"
                                            }
                                        >
                                            <p>{message.content}</p>
                                            <small>
                                                {mine ? "vous" : message.sender.username} ·{" "}
                                                {time.format(new Date(message.createdAt))}
                                            </small>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    );
                }}
            </Loaded>

            <form className="telegraph-form" onSubmit={send}>
                <Field
                    label="Écrire un message"
                    name="content"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="Écrire un message…"
                    maxLength={5000}
                    autoComplete="off"
                    error={error}
                />
                <Button type="submit" disabled={pending}>
                    {pending ? "Envoi…" : "Envoyer"}
                </Button>
            </form>
        </section>
    );
}
