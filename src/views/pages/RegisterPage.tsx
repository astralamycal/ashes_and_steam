import { useState } from "react";
import { Link } from "react-router";
import AuthForm from "../components/AuthForm.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import PasswordField from "../components/PasswordField.tsx";
import { passwordStrength } from "../passwordStrength.ts";

const benefits = [
    "Shop at the trading post with your copper",
    "Vote on the colony's projects",
    "Write in the survivors journal",
    "Receive air quality alerts",
];

export default function RegisterPage() {
    const [password, setPassword] = useState("");
    const strength = passwordStrength(password);

    return (
        <section className="auth-page auth-register">
            <h1>Survivors registry</h1>
            <p className="auth-subtitle">
                Create an account to shop, vote and follow the life of the colony
            </p>

            <AuthForm title="Registration">
                <Field
                    label="Username"
                    name="username"
                    autoComplete="username"
                    maxLength={255}
                    required
                />
                <Field
                    label="E-mail address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                />
                <PasswordField
                    label="Password"
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    onChange={(event) => setPassword(event.target.value)}
                />
                <div className="password-strength">
                    <meter aria-hidden="true" min={0} max={4} value={strength.score} />
                    <p>Strength: {strength.label} · 8 characters minimum</p>
                </div>
                <Field label="Promo code (optional)" name="promoCode" autoComplete="off" />
                <label className="auth-consent">
                    <input type="checkbox" name="consent" required /> I accept the legal notice and
                    the privacy policy (GDPR)
                </label>
                <Button type="submit">Create my account</Button>
                <p>
                    Already registered? <Link to="/login">Log in</Link>
                </p>
            </AuthForm>

            <aside className="auth-aside" aria-labelledby="why-register">
                <h2 id="why-register">Why register?</h2>
                <p className="auth-shelter">Shelter No. 13</p>
                <ul>
                    {benefits.map((benefit) => (
                        <li key={benefit}>{benefit}</li>
                    ))}
                </ul>
                <h3>Security</h3>
                <p>
                    Every login is confirmed by a code sent by e-mail (two-factor authentication).
                </p>
            </aside>
        </section>
    );
}
