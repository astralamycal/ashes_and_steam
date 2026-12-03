import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router";
import { api } from "../api";
import { currentReading } from "../mocks/air.ts";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar";
import type { Role } from "./sidebarItems";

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
            <a className="skip-link" href="#content">
                Skip to content
            </a>
            <RedAlertBanner level={currentReading.sulfur} />
            <header className="layout-header">
                <strong>Ashes &amp; Steam</strong>
                <Sidebar role={role} />
                {role === "Guest" && (
                    <nav className="layout-account" aria-label="Account">
                        <Link to="/login">Log in</Link> <Link to="/register">Sign up</Link>
                    </nav>
                )}
            </header>
            <main className="layout-main" id="content">
                <Outlet />
            </main>
            <footer className="layout-footer">
                <small>Ashes &amp; Steam · API : {apiStatus}</small>
            </footer>
        </div>
    );
}
