import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../../api/api.ts";
import AuthForm, { type FormResult } from "../../components/auth/AuthForm.tsx";
import "../../assets/styles/auth-register.css";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import PasswordField from "../../components/ui/PasswordField.tsx";
import { authFailure, fieldErrors, validate } from "../../utils/formErrors.ts";
import { passwordStrength } from "../../utils/passwordStrength.ts";
import { registerSchema } from "../../../shared/schemas/auth.schema.ts";

const benefits = [
    "Acheter au comptoir avec votre cuivre",
    "Voter pour les projets de la colonie",
    "Suivre le journal des survivants",
    "Recevoir les alertes de qualité de l'air",
];

const labels = {
    username: "Choisissez un nom d'utilisateur (255 caractères maximum).",
    email: "Adresse e-mail invalide.",
    password: "8 caractères minimum.",
};

export default function RegisterPage() {
    const [password, setPassword] = useState("");
    const strength = passwordStrength(password);
    const navigate = useNavigate();

    async function submit(values: Record<string, string>): Promise<FormResult> {
        const { username, email, password } = values;
        const fields = validate(registerSchema, { username, email, password }, labels);
        if (!values.consent) fields.consent = "Acceptez les mentions légales pour continuer.";
        if (Object.keys(fields).length > 0) return { fields };

        try {
            const { maskedEmail } = await api<{ maskedEmail: string }>("/auth/register", {
                method: "POST",
                body: { username, email, password },
            });
            navigate("/verify", { state: { maskedEmail } });
        } catch (error) {
            if (error instanceof ApiClientError && error.details) {
                return { fields: fieldErrors(error.details, labels) };
            }
            return authFailure(error);
        }
    }

    return (
        <section className="auth-page auth-register">
            <h1>Registre des survivants</h1>
            <p className="auth-subtitle">
                Créer un compte pour acheter, voter et suivre la vie de la colonie
            </p>

            <AuthForm title="Inscription" submit={submit}>
                {({ errors, pending }) => (
                    <>
                        <Field
                            label="Nom d'utilisateur"
                            name="username"
                            autoComplete="username"
                            maxLength={255}
                            required
                            error={errors.username}
                        />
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
                            autoComplete="new-password"
                            minLength={8}
                            required
                            error={errors.password}
                            onChange={(event) => setPassword(event.target.value)}
                        />
                        <div className="password-strength">
                            <meter aria-hidden="true" min={0} max={4} value={strength.score} />
                            <p>Robustesse : {strength.label} · 8 caractères minimum</p>
                        </div>
                        <Field
                            label="Code promo (facultatif)"
                            name="promoCode"
                            autoComplete="off"
                        />
                        <label className="auth-consent">
                            <input
                                type="checkbox"
                                name="consent"
                                required
                                aria-invalid={errors.consent ? true : undefined}
                                aria-describedby={errors.consent ? "consent-error" : undefined}
                            />{" "}
                            J'accepte les <Link to="/legal">mentions légales</Link> et la politique
                            de confidentialité (RGPD).
                        </label>
                        {errors.consent && (
                            <p className="field-error" id="consent-error">
                                {errors.consent}
                            </p>
                        )}
                        <Button type="submit" disabled={pending}>
                            Créer mon compte
                        </Button>
                        <p>
                            Déjà inscrit ? <Link to="/login">Se connecter</Link>
                        </p>
                    </>
                )}
            </AuthForm>

            <aside className="auth-aside" aria-labelledby="why-register">
                <h2 id="why-register">Pourquoi s'inscrire ?</h2>
                <p className="auth-shelter">Abri n°13</p>
                <ul>
                    {benefits.map((benefit) => (
                        <li key={benefit}>{benefit}</li>
                    ))}
                </ul>
                <h3>Sécurité</h3>
                <p>
                    Chaque connexion est confirmée par un code envoyé par e-mail (double
                    authentification).
                </p>
            </aside>
        </section>
    );
}
