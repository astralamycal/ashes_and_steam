import { useState } from "react";
import { Link, useMatches } from "react-router";
import type { AirStatusDto } from "../../shared/dto/index.ts";
import { api } from "../api.ts";
import { formatCopper } from "../money.ts";
import type { Me } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import Button from "./Button.tsx";
import { LogoutIcon, MenuIcon } from "./Icons.tsx";
import type { Role } from "./sidebarItems.ts";

const defaultTitle = "Ashes & Steam";

type HeaderProps = {
    role: Role;
    cartCount?: number;
    airStatus?: AirStatusDto;
    isMenuOpen?: boolean;
    onToggleMenu?: () => void;
    sidebarId?: string;
};

function formatTelegraphMessage(airStatus?: AirStatusDto): string {
    if (!airStatus) {
        return "TÉLÉGRAPHE · En attente de transmission";
    }

    const prefix = airStatus.alert ? "ALERTE ROUGE" : "TÉLÉGRAPHE";
    return `${prefix} · Soufre : ${airStatus.level} %`;
}

export default function Header({
    role,
    cartCount = 0,
    airStatus,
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

    return (
        <header className="layout-header">
            <div className="header-telegraph" role="region" aria-label="Bandeau du Télégraphe">
                <p className="header-telegraph-text">{formatTelegraphMessage(airStatus)}</p>
            </div>
            <div className="header-main">
                <div className="header-leading">
                    {onToggleMenu && (
                        <Button
                            type="button"
                            variant="secondary"
                            className="header-menu-button"
                            aria-expanded={isMenuOpen}
                            aria-controls={sidebarId}
                            aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
                            onClick={onToggleMenu}
                        >
                            <MenuIcon />
                            <span className="header-menu-label">Menu</span>
                        </Button>
                    )}
                    <p className="header-title">{pageTitle}</p>
                </div>
                <div className="header-actions">
                    <nav className="header-shortcuts" aria-label="Liens rapides">
                        <Link to="/">Accueil</Link>
                        {isConnected && (
                            <Link
                                to="/cart"
                                aria-label={`Panier, ${cartCount} ${cartCount > 1 ? "articles" : "article"}`}
                            >
                                Panier <span aria-hidden="true">{cartCount}</span>
                            </Link>
                        )}
                    </nav>
                    <nav className="header-account" aria-label="Compte">
                        {isConnected ? (
                            <>
                                {me.data && (
                                    <span className="header-wallet">
                                        {formatCopper(me.data.wallet)}
                                    </span>
                                )}
                                <Link to="/profile">Mon profil</Link>
                                <Button
                                    variant="secondary"
                                    aria-label="Se déconnecter"
                                    onClick={handleLogout}
                                    disabled={logoutState}
                                >
                                    <LogoutIcon />
                                </Button>
                                {logoutError && (
                                    <p className="error-message">Erreur lors de la déconnexion.</p>
                                )}
                            </>
                        ) : (
                            <Link to="/login">Connexion</Link>
                        )}
                    </nav>
                </div>
            </div>
        </header>
    );
}
