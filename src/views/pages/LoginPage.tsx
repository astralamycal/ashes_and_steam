import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../api.ts";
import AuthForm, { type FormResult } from "../components/AuthForm.tsx";
import AuthSteps from "../components/AuthSteps.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import PasswordField from "../components/PasswordField.tsx";
import { authFailure, fieldErrors, validate } from "../formErrors.ts";
import { loginSchema } from "../../shared/schemas/auth.schema.ts";

const terminalLines = [
    "ABRI N°13 · TERMINAL D'ACCÈS",
    "IDENTIFICATION REQUISE",
    "double authentification : ACTIVE",
    "canal : courrier pneumatique (e-mail)",
    "en attente des identifiants_",
];

const labels = { email: "Adresse e-mail invalide.", password: "Saisissez votre mot de passe." };

export default function LoginPage() {
    const navigate = useNavigate();

    async function submit(values: Record<string, string>): Promise<FormResult> {
        const { email, password } = values;
        const remember = values.remember !== undefined;
        const fields = validate(loginSchema, { email, password, remember }, labels);
        if (Object.keys(fields).length > 0) return { fields };

        try {
            const { maskedEmail } = await api<{ maskedEmail: string }>("/auth/login", {
                method: "POST",
                body: { email, password, remember },
            });
            navigate("/verify", { state: { maskedEmail } });
        } catch (error) {
            if (error instanceof ApiClientError && error.details) {
                return { fields: fieldErrors(error.details, labels) };
            }
            const failure = authFailure(error);
            // Comme dans la maquette, l'erreur d'identifiants s'affiche sous le mot de passe.
            return error instanceof ApiClientError && error.code === "INVALID_CREDENTIALS"
                ? { fields: { password: failure.form ?? "" } }
                : failure;
        }
    }

    return (
        <section className="auth-page auth-login">
            <h1>Connexion</h1>
            <p className="auth-subtitle">Étape 1 sur 2 · identifiants, puis code reçu par e-mail</p>

            <AuthForm title="Identification" submit={submit}>
                {({ errors, pending }) => (
                    <>
                        <Field
                            label="E-mail"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            error={errors.email}
                        />
                        <PasswordField
                            label="Mot de passe"
                            name="password"
                            autoComplete="current-password"
                            required
                            error={errors.password}
                        />
                        <label className="auth-remember">
                            <input type="checkbox" role="switch" name="remember" /> Rester connecté
                            sur cet appareil
                        </label>
                        <Button type="submit" disabled={pending}>
                            Continuer
                        </Button>
                        {/* Aucune route de réinitialisation pour l'instant. */}
                        <Button variant="secondary" className="auth-forgot">
                            Mot de passe oublié ?
                        </Button>
                        <p>
                            Pas encore de compte ? <Link to="/register">S'inscrire</Link>
                        </p>
                    </>
                )}
            </AuthForm>

            <AuthSteps current={1} />

            <aside className="auth-aside auth-terminal" aria-labelledby="access-terminal">
                <h2 id="access-terminal">Terminal d'accès</h2>
                <ul>
                    {terminalLines.map((line) => (
                        <li key={line}>{line}</li>
                    ))}
                </ul>
            </aside>
        </section>
    );
}
