import { useState } from "react";
import { Link, useMatches, useSearchParams } from "react-router";
import { api } from "../api.ts";
import { formatCopper } from "../money.ts";
import type { Me } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import type { Role } from "./sidebarItems.ts";

const defaultTitle = "Ashes & Steam";

type HeaderProps = {
    role: Role;
    cartCount?: number;
    isMenuOpen?: boolean;
    onToggleMenu?: () => void;
    sidebarId?: string;
};

export default function Header({
    role,
    cartCount = 0,
    isMenuOpen = false,
    onToggleMenu,
    sidebarId = "primary-sidebar",
}: HeaderProps) {
    const handle = useMatches().at(-1)?.handle;
    const routeTitle =
        typeof handle === "object" &&
        handle !== null &&
        "title" in handle &&
        typeof handle.title === "string"
            ? handle.title
            : undefined;
    const pageTitle = routeTitle ?? defaultTitle;
    // La recherche n'apparaît que sur les pages qui la lisent (route avec `search: true`).
    const hasSearch =
        typeof handle === "object" &&
        handle !== null &&
        "search" in handle &&
        handle.search === true;
    const [params, setParams] = useSearchParams();
    const isConnected = role !== "Guest";
    const me = useApi<Me>(isConnected ? "/me" : null);
    const [logoutState, setLogoutState] = useState(false);
    const [logoutError, setLogoutError] = useState(false);

    const handleLogout = async () => {
        setLogoutState(true);
        setLogoutError(false);
        try {
            await api("/auth/logout", { method: "POST" });
            window.location.assign("/login");
        } catch {
            setLogoutError(true);
        } finally {
            setLogoutState(false);
        }
    };

    const hasCart = role === "User" || role === "Editor";
    const roleLabel = role === "Editor" ? "Éditeur" : role === "Admin" ? "Admin" : undefined;

    return (
        <header className="layout-header bar">
            {onToggleMenu && (
                <button
                    type="button"
                    className="header-menu-button"
                    aria-expanded={isMenuOpen}
                    aria-controls={sidebarId}
                    aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
                    onClick={onToggleMenu}
                >
                    <span aria-hidden="true" />
                </button>
            )}
            <Link className="header-logo" to="/" aria-label="Ashes & Steam, accueil">
                A&amp;S
            </Link>
            <p className="header-title">{isMenuOpen ? "Menu" : pageTitle}</p>
            <Link className="header-home" to="/" aria-label="Accueil" />
            {hasCart && (
                <Link
                    className="header-cart"
                    to="/cart"
                    aria-label={`Panier, ${cartCount} ${cartCount > 1 ? "articles" : "article"}`}
                >
                    {cartCount > 0 && (
                        <span className="header-cart-badge" aria-hidden="true">
                            {cartCount}
                        </span>
                    )}
                </Link>
            )}
            {role === "Admin" && (
                <Link className="header-engine-room" to="/admin" aria-label="Salle des machines" />
            )}
            <span className="header-spacer" />
            {hasSearch && (
                <form className="header-search" role="search" onSubmit={(e) => e.preventDefault()}>
                    <input
                        type="search"
                        name="q"
                        aria-label="Rechercher un article"
                        placeholder="Rechercher un article…"
                        value={params.get("q") ?? ""}
                        onChange={(e) => {
                            const value = e.target.value;
                            setParams(
                                (current) => {
                                    const next = new URLSearchParams(current);
                                    if (value) next.set("q", value);
                                    else next.delete("q");
                                    // Une nouvelle recherche ramène à la première page.
                                    next.delete("page");
                                    return next;
                                },
                                { replace: true },
                            );
                        }}
                    />
                </form>
            )}
            <span className="header-separator" />
            {isConnected ? (
                <>
                    {roleLabel && <span className="header-role">{roleLabel}</span>}
                    {me.data && (
                        <span className="header-wallet">{formatCopper(me.data.wallet)}</span>
                    )}
                    <Link className="header-avatar" to="/profile" aria-label="Mon profil" />
                    <button
                        type="button"
                        className="header-logout"
                        aria-label="Se déconnecter"
                        onClick={handleLogout}
                        disabled={logoutState}
                    />
                    {logoutError && <p className="error-message">Erreur lors de la déconnexion.</p>}
                </>
            ) : (
                <>
                    <Link className="header-button" to="/login">
                        Connexion
                    </Link>
                    <Link className="header-button is-filled" to="/register">
                        Inscription
                    </Link>
                </>
            )}
        </header>
    );
}
