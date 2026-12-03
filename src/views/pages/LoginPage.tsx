import { Link } from "react-router";
import AuthForm from "../components/AuthForm.tsx";
import AuthSteps from "../components/AuthSteps.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import PasswordField from "../components/PasswordField.tsx";

const terminalLines = [
    "SHELTER No. 13 · ACCESS TERMINAL",
    "IDENTIFICATION REQUIRED",
    "two-factor authentication: ACTIVE",
    "channel: pneumatic mail (e-mail)",
    "waiting for credentials_",
];

export default function LoginPage() {
    return (
        <section className="auth-page auth-login">
            <h1>Log in</h1>
            <p className="auth-subtitle">
                Step 1 of 2 · credentials, then a code received by e-mail
            </p>

            <AuthForm title="Identification">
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
                    autoComplete="current-password"
                    required
                />
                <label className="auth-remember">
                    <input type="checkbox" role="switch" name="remember" /> Stay logged in on this
                    device
                </label>
                <Button type="submit">Continue</Button>
                {/* Aucune route de réinitialisation pour l'instant. */}
                <Button variant="secondary" className="auth-forgot">
                    Forgot your password?
                </Button>
                <p>
                    No account yet? <Link to="/register">Sign up</Link>
                </p>
            </AuthForm>

            <AuthSteps current={1} />

            <aside className="auth-aside auth-terminal" aria-labelledby="access-terminal">
                <h2 id="access-terminal">Access terminal</h2>
                <ul>
                    {terminalLines.map((line) => (
                        <li key={line}>{line}</li>
                    ))}
                </ul>
            </aside>
        </section>
    );
}
