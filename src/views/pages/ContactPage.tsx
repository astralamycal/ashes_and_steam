import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { contactSchema } from "../../shared/schemas/contact.schema.ts";
import { ApiClientError, api } from "../api.ts";
import "../assets/styles/contact.css";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Message from "../components/Message.tsx";
import { fieldErrors, validate, type FieldErrors } from "../formErrors.ts";

const labels = {
    name: "Indiquez votre nom (100 caractères maximum).",
    email: "Adresse e-mail invalide.",
    message: "Écrivez un message de 10 caractères minimum.",
};

function failureMessage(error: unknown) {
    if (error instanceof ApiClientError) {
        if (error.code === "NETWORK_ERROR")
            return "Serveur injoignable. Réessayez dans un instant.";
        if (error.status === 429) return "Trop de demandes : patientez un instant.";
    }
    return "Impossible d'envoyer le message. Réessayez dans un instant.";
}

export default function ContactPage() {
    const [errors, setErrors] = useState<FieldErrors>({});
    const [failure, setFailure] = useState<string>();
    const [sentEmail, setSentEmail] = useState<string>();
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const values = {
            name: String(data.get("name")),
            email: String(data.get("email")),
            message: String(data.get("message")),
        };

        const invalid = validate(contactSchema, values, labels);
        setErrors(invalid);
        setFailure(undefined);
        setSentEmail(undefined);
        if (Object.keys(invalid).length > 0) return;

        setPending(true);
        try {
            await api("/contact", { method: "POST", body: values });
            form.reset();
            setSentEmail(values.email);
        } catch (error) {
            if (error instanceof ApiClientError && error.details) {
                setErrors(fieldErrors(error.details, labels));
            } else {
                setFailure(failureMessage(error));
            }
        } finally {
            setPending(false);
        }
    }

    return (
        <section className="contact-page">
            <div className="contact-layout">
                <div className="contact-panel">
                    <p className="contact-intro">
                        Le message est envoyé par e-mail à l'équipe de la colonie.
                    </p>

                    {sentEmail ? (
                        <Message variant="success" className="message-confirmation">
                            <span className="message-confirmation-icon" aria-hidden="true" />
                            <h2 className="message-confirmation-title">Message envoyé</h2>
                            <p className="message-confirmation-copy">
                                Merci de nous avoir écrit. Nous vous répondrons à l’adresse{" "}
                                <strong>{sentEmail}</strong>.
                            </p>
                            <Link to="/">Retour à l’accueil</Link>
                        </Message>
                    ) : (
                        <form className="contact-fields" onSubmit={submit} noValidate>
                            <div className="contact-field">
                                <Field
                                    label="Nom"
                                    name="name"
                                    autoComplete="name"
                                    placeholder="Votre nom"
                                    maxLength={100}
                                    required
                                    error={errors.name}
                                />
                            </div>
                            <div className="contact-field">
                                <Field
                                    label="E-mail"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="vous@exemple.fr"
                                    required
                                    error={errors.email}
                                />
                            </div>
                            <div className="contact-field">
                                <Field
                                    label="Message"
                                    name="message"
                                    multiline
                                    rows={5}
                                    placeholder="Votre message..."
                                    maxLength={5000}
                                    required
                                    error={errors.message}
                                />
                            </div>
                            {failure && <Message variant="error">{failure}</Message>}
                            <Button type="submit" disabled={pending}>
                                {pending ? "Envoi…" : "Envoyer"}
                            </Button>
                        </form>
                    )}

                    <p className="contact-privacy">
                        Vos données servent uniquement à vous répondre.
                    </p>
                </div>
            </div>
        </section>
    );
}
