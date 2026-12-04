export type Role = "Guest" | "User" | "Editor" | "Admin";

export const sections = ["Comptoir", "Colonie", "Salle des machines"] as const;

type SidebarItem = {
    to: string;
    label: string;
    section: (typeof sections)[number];
    roles?: Role[];
};

type SidebarSection = {
    title: string;
    items: SidebarItem[];
};

const connected: Role[] = ["User", "Editor", "Admin"];

const items: SidebarItem[] = [
    { to: "/", label: "Tous les articles", section: "Comptoir" },
    { to: "/votes", label: "Votes", section: "Colonie", roles: connected },
    { to: "/survivors", label: "Journal", section: "Colonie" },
    { to: "/air-quality", label: "Qualité de l'air", section: "Colonie" },
    { to: "/contact", label: "Nous écrire", section: "Colonie" },
    { to: "/rotation-calendar", label: "Calendrier", section: "Colonie", roles: connected },
    {
        to: "/shadow-telegraph",
        label: "Télégraphe",
        section: "Salle des machines",
        roles: ["Editor", "Admin"],
    },
    {
        to: "/admin",
        label: "Administration",
        section: "Salle des machines",
        roles: ["Admin"],
    },
    { to: "/editor", label: "Éditeur", section: "Salle des machines", roles: ["Editor"] },
];

export const sidebarSections: SidebarSection[] = sections.map((title) => ({
    title,
    items: items.filter((item) => item.section === title),
}));

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
