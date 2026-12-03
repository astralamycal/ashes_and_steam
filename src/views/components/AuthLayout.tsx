import { Outlet } from "react-router";

// Les pages de connexion n'ont ni menu ni en-tête (wireframes).
export default function AuthLayout() {
    return (
        <main className="auth-layout">
            <h1>Ashes &amp; Steam</h1>
            <Outlet />
        </main>
    );
}
