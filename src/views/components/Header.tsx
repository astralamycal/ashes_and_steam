import { Link, useMatches } from "react-router";
import type { Role } from "./sidebarItems.ts";

export default function Header({ role }: { role: Role }) {
    // Chaque route donne son titre via `handle` ; la plus profonde l'emporte.
    const handle = useMatches().at(-1)?.handle as { title: string } | undefined;

    return (
        <header className="layout-header">
            <p className="header-title">{handle?.title ?? "Ashes & Steam"}</p>
            <nav className="header-shortcuts" aria-label="Shortcuts">
                <Link to="/">Home</Link>
                {(role === "User" || role === "Editor") && <Link to="/cart">Cart</Link>}
                {role === "Admin" && <Link to="/admin">Settings</Link>}
            </nav>
            <nav className="header-account" aria-label="Account">
                {role === "Guest" ? (
                    <Link to="/login">Log in</Link>
                ) : (
                    <>
                        {role !== "User" && <span className="header-role">{role}</span>}
                        <Link to="/profile">Profile</Link>
                    </>
                )}
            </nav>
        </header>
    );
}
