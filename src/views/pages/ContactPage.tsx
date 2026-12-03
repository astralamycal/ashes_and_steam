import { useState, type FormEvent } from "react";
import Field from "../components/Field";
import { MessageConfirmation } from "../components/Message";

export default function ContactPage() {
    const [sent, setSent] = useState(false);
    const [email, setEmail] = useState("");

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);

        // TODO: brancher ici l'envoi réel quand un back-end existera.
        // Pour l'instant, la confirmation est simulée : rien n'est envoyé.
        setEmail(String(data.get("email") ?? ""));
        setSent(true);
        form.reset();
    }

    return (
        <section>
            <header>
                <h1>Nous écrire</h1>
                <p>Le message est envoyé par e-mail à l'équipe de la colonie.</p>
            </header>

            <MessageConfirmation sent={sent} email={email} onClose={() => setSent(false)} />

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                }}
            >
                <figure style={{ margin: 0 }}>
                    <div
                        aria-hidden="true"
                        style={{
                            display: "grid",
                            placeItems: "center",
                            minHeight: "320px",
                            backgroundColor: "#d9d9d9",
                        }}
                    >
                        <div
                            style={{
                                width: "55%",
                                aspectRatio: "1",
                                borderRadius: "50%",
                                backgroundColor: "#b8b8b8",
                            }}
                        />
                    </div>
                    <figcaption style={{ marginTop: "12px" }}>
                        Vos données servent uniquement à vous répondre.
                    </figcaption>
                </figure>

                <form onSubmit={handleSubmit}>
                    <div style={{ display: "grid", gap: "16px" }}>
                        <Field
                            id="contact-name"
                            label="Nom"
                            name="name"
                            placeholder="Votre nom"
                            required
                        />
                        <Field
                            id="contact-email"
                            label="E-mail"
                            name="email"
                            type="email"
                            placeholder="vous@exemple.fr"
                            required
                        />
                        <Field
                            id="contact-message"
                            label="Message"
                            name="message"
                            multiline
                            placeholder="Votre message..."
                            rows={5}
                            required
                        />

                        <button type="submit">Envoyer</button>
                    </div>
                </form>
            </div>
        </section>
    );
}
