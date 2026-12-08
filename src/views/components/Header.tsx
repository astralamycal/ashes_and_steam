import { Link, useMatches } from "react-router";
import { api } from "../api.ts";
import { formatCopper } from "../money.ts";
import type { Me } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import Button from "./Button.tsx";
import type { Role } from "./sidebarItems.ts";

const defaultTitle = "Ashes & Steam";

export default function Header({ role, cartCount = 0 }: { role: Role; cartCount?: number }) {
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

    return (
        <header className="layout-header">
            <p className="header-title">{pageTitle}</p>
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
                            <span className="header-wallet">{formatCopper(me.data.wallet)}</span>
                        )}
                        <Link to="/profile">Mon profil</Link>
                        <Button
                            variant="secondary"
                            // Bouton texte provisoire, à remplacer par l'icône de la maquette.
                            // Rechargement complet : la session et le panier repartent de zéro.
                            onClick={() =>
                                api("/auth/logout", { method: "POST" })
                                    .catch(() => {})
                                    .finally(() => window.location.assign("/login"))
                            }
                        >
                            Déconnexion
                        </Button>
                    </>
                ) : (
                    <Link to="/login">Connexion</Link>
                )}
            </nav>
        </header>
    );
}
