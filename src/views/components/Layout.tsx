import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { ApiClientError, api } from "../api";
import { currentReading } from "../mocks/air.ts";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar.tsx";
import type { Role } from "./sidebarItems.ts";

export default function Layout() {
    const [role, setRole] = useState<Role>("Guest");
    const [authError, setAuthError] = useState<string | null>(null);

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

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="layout">
            <a className="skip-link" href="#content">
                Aller au contenu
            </a>
            <RedAlertBanner level={currentReading.sulfur} />
            <div className="layout-row">
                <Sidebar role={role} />
                <div className="layout-body">
                    <Header role={role} />
                    <main className="layout-main" id="content">
                        {authError && (
                            <p role="alert">Échec de la vérification de session : {authError}</p>
                        )}
                        <Outlet />
                    </main>
                    <Footer />
                </div>
            </div>
        </div>
    );
}
