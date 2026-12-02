import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { api } from "../api";
import Navigation, { type Role } from "./Navigation";

export default function Layout() {
    const [role, setRole] = useState<Role>("Guest");
    const [apiStatus, setApiStatus] = useState("…");

    useEffect(() => {
        api<{ user: { role: Role } }>("/auth/me")
            .then(({ user }) => setRole(user.role))
            .catch(() => setRole("Guest")); // 401 = visiteur non connecté
        // Appel de test de l'API (permet de vérifier le proxy Vite).
        api<{ status: string }>("/health")
            .then(({ status }) => setApiStatus(status))
            .catch((error: Error) => setApiStatus(error.message));
    }, []);

    return (
        <div className="layout">
            <a className="skip-link" href="#contenu">
                Aller au contenu
            </a>
            <header className="layout-header">
                <strong>Ashes &amp; Steam</strong>
                <Navigation role={role} />
            </header>
            <main className="layout-main" id="contenu">
                <Outlet />
            </main>
            <footer className="layout-footer">
                <small>Ashes &amp; Steam · API : {apiStatus}</small>
            </footer>
        </div>
    );
}
