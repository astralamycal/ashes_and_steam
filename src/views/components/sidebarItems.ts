export type Role = "Guest" | "User" | "Editor" | "Admin";

export const sections = ["Shop", "Colony", "Engine room"] as const;

type SidebarItem = {
    to: string;
    label: string;
    section: (typeof sections)[number];
    roles?: Role[];
};

const connected: Role[] = ["User", "Editor", "Admin"];

// Sans `roles`, le lien est visible par tous. Masquer un lien ne protège pas : l'API vérifie les droits.
const items: SidebarItem[] = [
    { to: "/", label: "All items", section: "Shop" },
    { to: "/votes", label: "Votes", section: "Colony", roles: connected },
    { to: "/survivors", label: "Journal", section: "Colony" },
    { to: "/rotation-calendar", label: "Calendar", section: "Colony", roles: connected },
    { to: "/air-quality", label: "Air quality", section: "Colony" },
    { to: "/contact", label: "Contact", section: "Colony" },
    { to: "/editor", label: "Editor panel", section: "Engine room", roles: ["Editor"] },
    { to: "/admin", label: "Admin", section: "Engine room", roles: ["Admin"] },
    {
        to: "/shadow-telegraph",
        label: "Telegraph",
        section: "Engine room",
        roles: ["Editor", "Admin"],
    },
];

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
