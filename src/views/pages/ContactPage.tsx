import type { FormEvent } from "react";

export default function ContactPage() {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
    }

    return (
        <section>
            <header>
                <h1>Nous écrire</h1>
                <p>
                    Le message est envoyé par e-mail à l'équipe de la colonie.
                </p>
            </header>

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
                        <label
                            style={{ display: "grid", gap: "8px" }}
                            htmlFor="contact-name"
                        >
                            Nom
                            <input
                                id="contact-name"
                                type="text"
                                placeholder="Votre nom"
                            />
                        </label>

                        <label
                            style={{ display: "grid", gap: "8px" }}
                            htmlFor="contact-email"
                        >
                            E-mail
                            <input
                                id="contact-email"
                                type="email"
                                placeholder="vous@exemple.fr"
                            />
                        </label>

                        <label
                            style={{ display: "grid", gap: "8px" }}
                            htmlFor="contact-message"
                        >
                            Message
                            <textarea
                                id="contact-message"
                                placeholder="Votre message..."
                                rows={5}
                            />
                        </label>

                        <button type="submit">Envoyer</button>
                    </div>
                </form>
            </div>
        </section>
    );
}