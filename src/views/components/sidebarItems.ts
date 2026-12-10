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

const items: SidebarItem[] = [
    { to: "/", label: "Tous les articles", section: "Comptoir" },
    { to: "/votes", label: "Votes", section: "Colonie" },
    { to: "/survivors", label: "Journal", section: "Colonie" },
    { to: "/rotation-calendar", label: "Calendrier", section: "Colonie" },
    { to: "/air-quality", label: "Qualité de l’air", section: "Colonie" },
    { to: "/contact", label: "Nous écrire", section: "Colonie" },
    {
        to: "/editor",
        label: "Atelier de l'éditeur",
        section: "Salle des machines",
        roles: ["Editor"],
    },
    { to: "/admin", label: "Tableau de bord", section: "Salle des machines", roles: ["Admin"] },
    { to: "/admin/users", label: "Utilisateurs", section: "Salle des machines", roles: ["Admin"] },
    { to: "/admin/products", label: "Articles", section: "Salle des machines", roles: ["Admin"] },
    { to: "/admin/orders", label: "Commandes", section: "Salle des machines", roles: ["Admin"] },
    {
        to: "/admin/promo-codes",
        label: "Codes de réduction",
        section: "Salle des machines",
        roles: ["Admin"],
    },
    {
        to: "/admin/votes/new",
        label: "Créer un vote",
        section: "Salle des machines",
        roles: ["Admin"],
    },
    { to: "/admin/events", label: "Événements", section: "Salle des machines", roles: ["Admin"] },
    {
        to: "/shadow-telegraph",
        label: "Télégraphe",
        section: "Salle des machines",
        roles: ["Editor", "Admin"],
    },
];

export const sidebarSections: SidebarSection[] = sections.map((title) => ({
    title,
    items: items.filter((item) => item.section === title),
}));

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
