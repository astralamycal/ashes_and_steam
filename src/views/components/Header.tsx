import { Link, useMatches } from "react-router";
import type { Role } from "./sidebarItems.ts";

const defaultTitle = "Ashes & Steam";

const staffRoleLabels: Partial<Record<Role, string>> = {
    Admin: "Administrateur",
    Editor: "Éditeur",
};

export default function Header({ role }: { role: Role }) {
    // Chaque route donne son titre via `handle` ; la plus profonde l'emporte.
    const handle = useMatches().at(-1)?.handle as { title?: string } | undefined;
    const canUseCart = role === "User" || role === "Editor";
    const staffRoleLabel = staffRoleLabels[role];

    return (
        <header className="layout-header">
            <p className="header-title">{handle?.title ?? defaultTitle}</p>
            <nav className="header-shortcuts" aria-label="Raccourcis">
                <Link to="/">Accueil</Link>
                {canUseCart && <Link to="/cart">Panier</Link>}
                {role === "Admin" && <Link to="/admin">Paramètres</Link>}
            </nav>
            <nav className="header-account" aria-label="Compte">
                {role === "Guest" ? (
                    <Link to="/login">Connexion</Link>
                ) : (
                    <>
                        {staffRoleLabel && <span className="header-role">{staffRoleLabel}</span>}
                        <Link to="/profile">Mon profil</Link>
                    </>
                )}
            </nav>
        </header>
    );
}
