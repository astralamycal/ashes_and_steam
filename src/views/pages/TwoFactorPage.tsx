import { useEffect, useState } from "react";
import { Link } from "react-router";
import AuthForm from "../components/AuthForm.tsx";
import AuthSteps from "../components/AuthSteps.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";

const RESEND_DELAY = 45;

export default function TwoFactorPage() {
    const [wait, setWait] = useState(RESEND_DELAY);

    useEffect(() => {
        if (wait === 0) return;
        const timer = setTimeout(() => setWait(wait - 1), 1000);
        return () => clearTimeout(timer);
    }, [wait]);

    return (
        <section className="auth-page auth-verify">
            <h1>Verification</h1>
            <p className="auth-subtitle">Step 2 of 2 · enter the code received by e-mail</p>

            <AuthForm title="Verification code">
                {/* Adresse fictive : le back fournira l'adresse masquée. */}
                <p>A 6-digit code was sent to r···@example.test</p>
                <Field
                    className="auth-code"
                    label="6-digit code"
                    name="code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoComplete="one-time-code"
                    required
                />
                <Button type="submit">Confirm the code</Button>
                <p>Code not received?</p>
                {/* L'envoi réel sera branché par le back. */}
                <Button variant="secondary" className="auth-resend" disabled={wait > 0}>
                    {wait > 0 ? `Resend in 0:${String(wait).padStart(2, "0")}` : "Resend the code"}
                </Button>
                <p>
                    <Link to="/login">Change account</Link>
                </p>
                <p>Also check your spam folder.</p>
            </AuthForm>

            <AuthSteps current={2} />
        </section>
    );
}
