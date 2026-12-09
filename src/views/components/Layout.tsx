import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import type { CartDto, PublicUser } from "../../shared/dto/index.ts";
import { ApiClientError, api } from "../api";
import { CART_CHANGED } from "../cartApi.ts";
import { useAirStatus } from "../useAirStatus.ts";
import "../assets/styles/layout.css";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import RedAlertBanner from "./RedAlertBanner.tsx";
import Sidebar from "./Sidebar.tsx";
import type { Role } from "./sidebarItems.ts";

const SIDEBAR_ID = "primary-sidebar";

export default function Layout() {
    const [role, setRole] = useState<Role>("Guest");
    const [hasAuthError, setHasAuthError] = useState(false);
    const [cartCount, setCartCount] = useState(0);
    const [hasCartError, setHasCartError] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const air = useAirStatus();
    const location = useLocation();
    // Tant que la session est inconnue, le rôle « Guest » par défaut ferait rediriger un connecté.
    const [checked, setChecked] = useState(false);

    const closeMenu = useCallback(() => {
        setIsMenuOpen(false);
    }, []);

    const toggleMenu = useCallback(() => {
        setIsMenuOpen((prev) => !prev);
    }, []);

    useEffect(() => {
        setIsMenuOpen(false);
    }, [location.pathname, location.search]);

    useEffect(() => {
        if (!isMenuOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsMenuOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isMenuOpen]);

    useEffect(() => {
        let isMounted = true;

        api<{ user: PublicUser }>("/auth/me")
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

    useEffect(() => {
        if (role !== "User" && role !== "Editor" && role !== "Admin") return;
        let isMounted = true;
        // Sans panier lisible, le compteur garde sa dernière valeur : il n'est qu'indicatif.
        const load = () =>
            api<CartDto>("/cart")
                .then(({ items }) => {
                    if (isMounted) {
                        setCartCount(items.reduce((sum, line) => sum + line.quantity, 0));
                        setHasCartError(false);
                    }
                })
                .catch((error: unknown) => {
                    if (isMounted) {
                        console.error("Failed to load cart", error);
                        setHasCartError(true);
                    }
                });
        load();
        window.addEventListener(CART_CHANGED, load);
        return () => {
            isMounted = false;
            window.removeEventListener(CART_CHANGED, load);
        };
    }, [role]);

    return (
        <div className={`layout${isMenuOpen ? " is-menu-open" : ""}`}>
            <a className="skip-link" href="#content">
                Aller au contenu
            </a>
            <Sidebar id={SIDEBAR_ID} role={role} isOpen={isMenuOpen} onClose={closeMenu} />
            {isMenuOpen && (
                <button
                    type="button"
                    className="sidebar-backdrop"
                    aria-label="Fermer le menu"
                    onClick={closeMenu}
                />
            )}
            {air && <RedAlertBanner alert={air.alert} level={air.level} />}
            <div className="layout-row">
                <div className="layout-body">
                    <Header
                        role={role}
                        cartCount={cartCount}
                        airStatus={air}
                        isMenuOpen={isMenuOpen}
                        onToggleMenu={toggleMenu}
                        sidebarId={SIDEBAR_ID}
                    />
                    <main className="layout-main" id="content">
                        {hasAuthError && <p role="alert">Échec de la vérification de session.</p>}
                        {hasCartError && <p role="alert">Échec du chargement du panier.</p>}
                        {/* Les pages lisent le rôle avec useOutletContext. */}
                        {checked && <Outlet context={role} />}
                    </main>
                    <Footer />
                </div>
            </div>
        </div>
    );
}
