import AuthForm from "../components/AuthForm.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";

export default function TwoFactorPage() {
    return (
        <AuthForm title="Enter code">
            <p>We’ve sent you a code, check your inbox and paste it below:</p>
            {/* Aucun format imposé : il sera fixé par le back. */}
            <Field
                label="Code"
                name="code"
                placeholder="Ex: 4FEC-76DS"
                autoComplete="one-time-code"
                required
            />
            <p>Haven’t received the code?</p>
            <Button variant="secondary">Resend e-mail</Button>
            <Button type="submit">Enter</Button>
        </AuthForm>
    );
}
