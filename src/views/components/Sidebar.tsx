import { NavLink } from "react-router";

export type Role = "Guest" | "User" | "Editor" | "Admin";

// Sans `roles`, le lien est visible par tous. Contenu provisoire, à ajuster avec la maquette.
const items: { to: string; label: string; roles?: Role[] }[] = [
    { to: "/", label: "Storefront" },
    { to: "/cart", label: "Cart", roles: ["User", "Editor", "Admin"] },
    { to: "/rotation-calendar", label: "Rotation calendar" },
    { to: "/shadow-telegraph", label: "Shadow telegraph" },
    { to: "/survivors", label: "Survivors journal" },
    { to: "/contact", label: "Contact" },
    { to: "/admin", label: "Admin", roles: ["Admin"] },
];

export default function Navigation({ role }: { role: Role }) {
    return (
        <nav className="layout-nav" aria-label="Navigation principale">
            <ul>
                {items
                    .filter((item) => !item.roles || item.roles.includes(role))
                    .map((item) => (
                        <li key={item.to}>
                            <NavLink to={item.to} end>
                                {item.label}
                            </NavLink>
                        </li>
                    ))}
            </ul>
        </nav>
    );
}
