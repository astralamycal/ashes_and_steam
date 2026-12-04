import { useState, type FormEvent } from "react";
import "../assets/styles/contact.css";
import { MessageConfirmation } from "../components/Message.tsx";

export default function ContactPage() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSent(true);
    }

    function handleCloseConfirmation() {
        setSent(false);
    }

    return (
        <section>
            <header>
                <h1>Nous écrire</h1>
                <p>Le message est envoyé par e-mail à l'équipe de la colonie.</p>
            </header>

            <div className="contact-layout">
                <figure className="contact-illustration">
                    <div className="contact-placeholder" aria-hidden="true">
                        <div className="contact-placeholder-circle" />
                    </div>
                    <figcaption className="contact-caption">
                        Vos données servent uniquement à vous répondre.
                    </figcaption>
                </figure>

                <form onSubmit={handleSubmit}>
                    <div className="contact-fields">
                        <label className="contact-field" htmlFor="contact-name">
                            Nom
                            <input id="contact-name" type="text" placeholder="Votre nom" required />
                        </label>

                        <label className="contact-field" htmlFor="contact-email">
                            E-mail
                            <input
                                id="contact-email"
                                type="email"
                                placeholder="vous@exemple.fr"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </label>

                        <label className="contact-field" htmlFor="contact-message">
                            Message
                            <textarea
                                id="contact-message"
                                placeholder="Votre message..."
                                rows={5}
                                required
                            />
                        </label>

                        <button type="submit">Envoyer</button>
                    </div>
                </form>
            </div>
            <MessageConfirmation sent={sent} email={email} onClose={handleCloseConfirmation} />
        </section>
    );
}
