export type Role = "Guest" | "User" | "Editor" | "Admin";

export const sections = ["Trading post", "Colony", "Engine room"] as const;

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

const items: SidebarItem[] = [
    { to: "/", label: "All items", section: "Trading post" },
    { to: "/votes", label: "Votes", section: "Colony" },
    { to: "/survivors", label: "Survivor log", section: "Colony" },
    { to: "/air-quality", label: "Air quality", section: "Colony" },
    { to: "/contact", label: "Contact us", section: "Colony" },
    { to: "/rotation-calendar", label: "Calendar", section: "Colony" },
    {
        to: "/shadow-telegraph",
        label: "Telegraph",
        section: "Engine room",
        roles: ["Editor", "Admin"],
    },
    { to: "/admin", label: "Tableau de bord", section: "Engine room", roles: ["Admin"] },
    { to: "/admin/users", label: "Utilisateurs", section: "Engine room", roles: ["Admin"] },
    { to: "/admin/products", label: "Articles", section: "Engine room", roles: ["Admin"] },
    { to: "/admin/orders", label: "Commandes", section: "Engine room", roles: ["Admin"] },
    {
        to: "/admin/promo-codes",
        label: "Codes de réduction",
        section: "Engine room",
        roles: ["Admin"],
    },
    { to: "/admin/votes/new", label: "Créer un vote", section: "Engine room", roles: ["Admin"] },
    { to: "/admin/events", label: "Événements", section: "Engine room", roles: ["Admin"] },
    { to: "/admin/logs", label: "Logs", section: "Engine room", roles: ["Admin"] },
    { to: "/editor", label: "Atelier de l'éditeur", section: "Engine room", roles: ["Editor"] },
];

export const sidebarSections: SidebarSection[] = sections.map((title) => ({
    title,
    items: items.filter((item) => item.section === title),
}));

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
