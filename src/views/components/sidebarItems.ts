export type Role = "Guest" | "User" | "Editor" | "Admin";

type SidebarItem = { to: string; label: string; roles?: Role[] };

const connected: Role[] = ["User", "Editor", "Admin"];

// Sans `roles`, le lien est visible par tous. Masquer un lien ne protège pas : l'API vérifie les droits.
const items: SidebarItem[] = [
    { to: "/", label: "Storefront" },
    { to: "/survivors", label: "Survivors journal" },
    { to: "/air-quality", label: "Air quality" },
    { to: "/cart", label: "Cart", roles: connected },
    { to: "/profile", label: "Profile", roles: connected },
    { to: "/votes", label: "Votes", roles: connected },
    { to: "/rotation-calendar", label: "Rotation calendar", roles: connected },
    { to: "/shadow-telegraph", label: "Shadow telegraph", roles: ["Editor", "Admin"] },
    { to: "/editor", label: "Editor panel", roles: ["Editor"] },
    { to: "/admin", label: "Admin", roles: ["Admin"] },
    { to: "/contact", label: "Contact" },
];

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
