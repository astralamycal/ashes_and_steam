import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router";
import { ApiClientError, api } from "../api";
import { currentReading } from "../mocks/air.ts";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar";
import type { Role } from "./sidebarItems";

export default function Layout() {
    const [role, setRole] = useState<Role | null>(null);
    const [authError, setAuthError] = useState<string | null>(null);
    const [apiStatus, setApiStatus] = useState("…");

    useEffect(() => {
        let isMounted = true;

        api<{ user: { role: Role } }>("/auth/me")
            .then(({ user }) => {
                if (isMounted) {
                    setRole(user.role);
                }
            })
            .catch((error: unknown) => {
                if (!isMounted) {
                    return;
                }

                if (error instanceof ApiClientError && error.status === 401) {
                    setRole("Guest");
                    return;
                }

                setAuthError(
                    error instanceof Error ? error.message : "Unknown authentication error",
                );
            });

        api<{ status: string }>("/health")
            .then(({ status }) => {
                if (isMounted) {
                    setApiStatus(status);
                }
            })
            .catch((error: unknown) => {
                if (isMounted) {
                    setApiStatus(error instanceof Error ? error.message : "Unknown API error");
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="layout" style={{ display: "flex", minHeight: "100vh" }}>
            <Sidebar />
            <div style={{ flex: 1, minWidth: 0 }}>
                <a className="skip-link" href="#content">
                    Skip to content
                </a>
                <RedAlertBanner level={currentReading.sulfur} />
                <header className="layout-header">
                    <strong>Ashes &amp; Steam</strong>
                    {(role === null || role === "Guest") && (
                        <nav className="layout-account" aria-label="Account">
                            <Link to="/login">Log in</Link> <Link to="/register">Sign up</Link>
                        </nav>
                    )}
                </header>
                <main className="layout-main" id="content">
                    {authError && <p role="alert">Session check failed: {authError}</p>}
                    <Outlet />
                </main>
                <footer className="layout-footer">
                    <small>Ashes &amp; Steam · API : {apiStatus}</small>
                </footer>
            </div>
        </div>
    );
}
