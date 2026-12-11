import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { ApiClientError, api } from "../../api/api.ts";
import AuthForm, { type FormResult } from "../../components/auth/AuthForm.tsx";
import "../../assets/styles/auth-verify.css";
import AuthSteps from "../../components/auth/AuthSteps.tsx";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import Message from "../../components/ui/Message.tsx";
import { authFailure, fieldErrors, validate } from "../../utils/formErrors.ts";
import { verifyTwoFactorSchema } from "../../../shared/schemas/auth.schema.ts";

const RESEND_DELAY = 45;
const labels = { code: "Saisissez les 6 chiffres du code." };

export default function TwoFactorPage() {
    const [wait, setWait] = useState(RESEND_DELAY);
    const [resendMessage, setResendMessage] = useState<{ ok: boolean; text: string }>();
    // L'adresse masquée vient de la réponse de /auth/login ou /auth/register.
    const maskedEmail = (useLocation().state as { maskedEmail?: string } | null)?.maskedEmail;
    const [shownEmail, setShownEmail] = useState(maskedEmail);

    useEffect(() => {
        if (wait === 0) return;
        const timer = setTimeout(() => setWait(wait - 1), 1000);
        return () => clearTimeout(timer);
    }, [wait]);

    async function submit(values: Record<string, string>): Promise<FormResult> {
        setResendMessage(undefined);
        const fields = validate(verifyTwoFactorSchema, { code: values.code }, labels);
        if (Object.keys(fields).length > 0) return { fields };

        try {
            await api("/auth/verify", { method: "POST", body: { code: values.code } });
            // Rechargement complet : le rôle de la session est relu pour afficher les bons liens.
            window.location.assign("/");
        } catch (error) {
            if (error instanceof ApiClientError && error.details) {
                return { fields: fieldErrors(error.details, labels) };
            }
            return authFailure(error);
        }
    }

    async function resend() {
        setResendMessage(undefined);
        try {
            const { maskedEmail: masked } = await api<{ maskedEmail: string }>("/auth/resend", {
                method: "POST",
            });
            setShownEmail(masked);
            setWait(RESEND_DELAY);
            setResendMessage({ ok: true, text: "Un nouveau code a été envoyé." });
        } catch (error) {
            setResendMessage({ ok: false, text: authFailure(error).form ?? "" });
        }
    }

    return (
        <section className="auth-page auth-verify">
            <h1>Vérification</h1>
            <p className="auth-subtitle">Étape 2 sur 2 · saisissez le code reçu par e-mail</p>

            <AuthForm title="Code de vérification" submit={submit}>
                {({ errors, pending }) => (
                    <>
                        <p>
                            Un code à 6 chiffres a été envoyé à{" "}
                            {shownEmail ?? "votre adresse e\u2011mail"}
                        </p>
                        <Field
                            className="auth-code"
                            label="Code à 6 chiffres"
                            name="code"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            autoComplete="one-time-code"
                            required
                            error={errors.code}
                        />
                        <Button type="submit" disabled={pending}>
                            Valider le code
                        </Button>
                        <p>Code non reçu ?</p>
                        <Button
                            variant="secondary"
                            className="auth-resend"
                            disabled={wait > 0}
                            onClick={resend}
                        >
                            {wait > 0
                                ? `Renvoyer dans 0:${String(wait).padStart(2, "0")}`
                                : "Renvoyer le code"}
                        </Button>
                        {resendMessage && (
                            <Message variant={resendMessage.ok ? "success" : "error"}>
                                {resendMessage.text}
                            </Message>
                        )}
                        <p>
                            <Link to="/login">Changer de compte</Link>
                        </p>
                        <p>Vérifiez aussi le dossier «&nbsp;indésirables&nbsp;».</p>
                    </>
                )}
            </AuthForm>

            <AuthSteps current={2} />
        </section>
    );
}
