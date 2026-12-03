import type { FormEvent } from "react";
import { Link } from "react-router";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";

// Page statique : l'envoi au back sera fait par l'équipe backend.
// Sans preventDefault, le navigateur rechargerait la page avec les champs dans l'adresse.
function handleSubmit(event: FormEvent) {
    event.preventDefault();
}

export default function RegisterPage() {
    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h2>Register</h2>
            <Field
                label="Username"
                name="username"
                autoComplete="username"
                maxLength={255}
                required
            />
            <Field label="E-mail address" name="email" type="email" autoComplete="email" required />
            <Field
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
            />
            <Field
                label="Confirm password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
            />
            <label className="auth-consent">
                <input type="checkbox" name="consent" required /> I agree to the processing of my
                personal data
            </label>
            <p>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
            <Button type="submit">Enter</Button>
        </form>
    );
}
