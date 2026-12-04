import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { api } from "../api";
import { currentReading } from "../mocks/air.ts";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar.tsx";
import type { Role } from "./sidebarItems.ts";

export default function Layout() {
    const [role, setRole] = useState<Role>("Guest");

    useEffect(() => {
        let isMounted = true;

        api<{ user: { role: Role } }>("/auth/me")
            .then(({ user }) => setRole(user.role))
            .catch(() => setRole("Guest")); // 401 = visiteur non connecté
    }, []);

    return (
        <div className="layout">
            <a className="skip-link" href="#content">
                Skip to content
            </a>
            <RedAlertBanner level={currentReading.sulfur} />
            <Sidebar role={role} />
            <div className="layout-body">
                <Header role={role} />
                <main className="layout-main" id="content">
                    <Outlet />
                </main>
                <Footer />
            </div>
        </div>
    );
}
