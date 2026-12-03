import { Link } from "react-router";
import AuthForm from "../components/AuthForm.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";

export default function LoginPage() {
    return (
        <AuthForm title="Identification">
            <Field label="E-mail address" name="email" type="email" autoComplete="email" required />
            <Field
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
            />
            <p>
                New to our service? <Link to="/register">Register</Link>
            </p>
            <Button type="submit">Enter</Button>
        </AuthForm>
    );
}
