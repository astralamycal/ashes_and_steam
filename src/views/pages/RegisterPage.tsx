import { Link } from "react-router";
import AuthForm from "../components/AuthForm.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";

export default function RegisterPage() {
    return (
        <AuthForm title="Register">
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
        </AuthForm>
    );
}
