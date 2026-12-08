import { useState, type FormEvent } from "react";
import { contactSchema } from "../../shared/schemas/contact.schema.ts";
import { ApiClientError, api } from "../api.ts";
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
    const [sent, setSent] = useState(false);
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
        setSent(false);
        if (Object.keys(invalid).length > 0) return;

        setPending(true);
        try {
            await api("/contact", { method: "POST", body: values });
            form.reset();
            setSent(true);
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
        <section>
            <header>
                <h1>Nous écrire</h1>
                <p>Le message est envoyé par e-mail à l'équipe de la colonie.</p>
            </header>

            <form onSubmit={submit} noValidate>
                <Field
                    label="Nom"
                    name="name"
                    autoComplete="name"
                    placeholder="Votre nom"
                    maxLength={100}
                    required
                    error={errors.name}
                />
                <Field
                    label="E-mail"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="vous@exemple.fr"
                    required
                    error={errors.email}
                />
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
                {sent && <Message variant="success">Message envoyé, merci !</Message>}
                {failure && <Message variant="error">{failure}</Message>}
                <Button type="submit" disabled={pending}>
                    {pending ? "Envoi…" : "Envoyer"}
                </Button>
            </form>

            <p>Vos données servent uniquement à vous répondre.</p>
        </section>
    );
}
