import { Link, useMatches } from "react-router";
import { api } from "../api.ts";
import Button from "./Button.tsx";
import type { Role } from "./sidebarItems.ts";

const defaultTitle = "Ashes & Steam";

const routeTitles: Record<string, string> = {
    Comptoir: "Shop",
    Shop: "Shop",
    Item: "Item",
    Connexion: "Log in",
    Inscription: "Sign up",
    Vérification: "Verification",
    "My cart": "Cart",
    Payment: "Payment",
    "Order confirmed": "Order confirmed",
    Invoice: "Invoice",
    "Calendrier de rotation": "Rotation calendar",
    Télégraphe: "Telegraph",
    Journal: "Survivor log",
    "Nous écrire": "Contact us",
    "Mon profil": "My profile",
    "Modifier le profil": "Edit profile",
    "Mes achats": "My purchases",
    Votes: "Votes",
    "Détail du vote": "Vote details",
    "Qualité de l'air": "Air quality",
    Éditeur: "Editor",
    Administration: "Administration",
};

export default function Header({ role, cartCount = 0 }: { role: Role; cartCount?: number }) {
    const handle = useMatches().at(-1)?.handle;
    const routeTitle =
        typeof handle === "object" &&
        handle !== null &&
        "title" in handle &&
        typeof handle.title === "string"
            ? handle.title
            : undefined;
    const pageTitle = routeTitle ? (routeTitles[routeTitle] ?? routeTitle) : defaultTitle;
    const canUseCart = role === "User" || role === "Editor";
    const isConnected = role !== "Guest";

    return (
        <header className="layout-header" style={{ display: "flex" }}>
            <p className="header-title">{pageTitle}</p>
            <nav className="header-shortcuts" aria-label="Quick links">
                <Link to="/">Home</Link>
                {canUseCart && (
                    <Link
                        to="/cart"
                        aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                    >
                        Cart <span aria-hidden="true">{cartCount}</span>
                    </Link>
                )}
            </nav>
            <nav className="header-account" aria-label="Account">
                {isConnected ? (
                    <>
                        <span className="header-wallet">128 Cu</span>
                        <Link to="/profile">My profile</Link>
                        <Button
                            variant="secondary"
                            // Rechargement complet : la session et le panier repartent de zéro.
                            onClick={() =>
                                api("/auth/logout", { method: "POST" })
                                    .catch(() => {})
                                    .finally(() => window.location.assign("/login"))
                            }
                        >
                            Log out
                        </Button>
                    </>
                ) : (
                    <Link to="/login">Log in</Link>
                )}
            </nav>
        </header>
    );
}
