import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { createMessageSchema } from "../../../shared/schemas/message.schema.ts";
import { ApiClientError, api } from "../../api/api.ts";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import { useApi } from "../../hooks/useApi.ts";
import { useSocket } from "../../hooks/useSocket.ts";
import type { MessageDto } from "../../../shared/dto/index.ts";
import "../../assets/styles/telegraph.css";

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

// Écart (px) sous lequel on considère que l'utilisateur lit la fin du fil.
const END_GAP = 40;

// Fil du télégraphe. Tant que l'utilisateur est en bas, chaque nouveau message fait défiler
// jusqu'à lui. S'il remonte lire d'anciens messages, le fil ne bouge plus et un bouton propose
// de revenir aux derniers messages (avec le nombre de messages arrivés entre-temps).
function TelegraphLog({ messages, myId }: { messages: MessageDto[]; myId?: number }) {
    const log = useRef<HTMLDivElement>(null);
    const atEnd = useRef(true);
    const seen = useRef(0);
    const [unread, setUnread] = useState(0);
    const [away, setAway] = useState(false);

    function scrollToEnd(smooth: boolean) {
        const element = log.current;
        if (!element) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior = smooth && !reduce ? "smooth" : "auto";
        element.scrollTo({ top: element.scrollHeight, behavior });
        atEnd.current = true;
        setAway(false);
        setUnread(0);
    }

    // Avant l'affichage : premier rendu et nouveaux messages.
    useLayoutEffect(() => {
        const added = messages.slice(seen.current);
        seen.current = messages.length;
        if (added.length === 0) return;
        const mine = added.some((message) => message.sender.id === myId);
        if (atEnd.current || mine) scrollToEnd(false);
        else setUnread((count) => count + added.length);
    }, [messages, myId]);

    function onScroll() {
        const element = log.current;
        if (!element) return;
        const end = element.scrollHeight - element.scrollTop - element.clientHeight < END_GAP;
        atEnd.current = end;
        setAway(!end);
        if (end) setUnread(0);
    }

    return (
        <div className="telegraph-log-frame">
            <div
                ref={log}
                className="telegraph-log"
                role="log"
                aria-live="polite"
                aria-label="Messages du télégraphe"
                onScroll={onScroll}
            >
                {messages.length === 0 && (
                    <Message variant="empty">Aucun message pour l'instant.</Message>
                )}
                <ul className="telegraph-messages">
                    {messages.map((message) => {
                        const mine = message.sender.id === myId;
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
            {away && (
                <button
                    type="button"
                    className="telegraph-latest"
                    onClick={() => scrollToEnd(true)}
                >
                    {unread === 0
                        ? "↓ Derniers messages"
                        : unread === 1
                          ? "↓ 1 nouveau message"
                          : `↓ ${unread} nouveaux messages`}
                </button>
            )}
        </div>
    );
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

                    return <TelegraphLog messages={[...all.values()]} myId={me.data?.user.id} />;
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
