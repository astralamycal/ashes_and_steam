import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { ApiClientError, api } from "../api";
import { currentReading } from "../mocks/air.ts";
import "../assets/styles/layout.css";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar.tsx";
import type { Role } from "./sidebarItems.ts";

export default function Layout() {
    const [role, setRole] = useState<Role>("Guest");
    const [hasAuthError, setHasAuthError] = useState(false);
    // Tant que la session est inconnue, le rôle « Guest » par défaut ferait rediriger un connecté.
    const [checked, setChecked] = useState(false);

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

                const isUnauthenticated = error instanceof ApiClientError && error.status === 401;
                if (isUnauthenticated) {
                    return;
                }

                setHasAuthError(true);
            })
            .finally(() => {
                if (isMounted) setChecked(true);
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
                        {hasAuthError && <p role="alert">Échec de la vérification de session.</p>}
                        {/* Les pages lisent le rôle avec useOutletContext. */}
                        {checked && <Outlet context={role} />}
                    </main>
                    <Footer />
                </div>
            </div>
        </div>
    );
}
