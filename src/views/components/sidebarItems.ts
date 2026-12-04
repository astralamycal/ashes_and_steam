export type Role = "Guest" | "User" | "Editor" | "Admin";

export const sections = ["COMPTOIR", "COLONIE", "AUTRES PAGES", "Engine room"] as const;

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
    { to: "/", label: "Tous les articles", section: "COMPTOIR" },
    { to: "/?category=nourriture", label: "Nourriture", section: "COMPTOIR" },
    { to: "/?category=medecine", label: "Médecine", section: "COMPTOIR" },
    { to: "/?category=soins", label: "Soins", section: "COMPTOIR" },
    { to: "/?category=outils", label: "Outils", section: "COMPTOIR" },
    { to: "/votes", label: "Votes", section: "COLONIE", roles: connected },
    {
        to: "/shadow-telegraph",
        label: "Journal",
        section: "COLONIE",
        roles: ["Editor", "Admin"],
    },
    { to: "/rotation-calendar", label: "Calendrier", section: "COLONIE", roles: connected },
    { to: "/air-quality", label: "Qualité de l'air", section: "COLONIE" },
    { to: "/contact", label: "Nous écrire", section: "COLONIE" },
    { to: "/profile", label: "Mon profil", section: "AUTRES PAGES", roles: connected },
    {
        to: "/profile/edit",
        label: "Modifier le profil",
        section: "AUTRES PAGES",
        roles: connected,
    },
    { to: "/cart", label: "Panier", section: "AUTRES PAGES", roles: connected },
    {
        to: "/profile/purchases",
        label: "Mes achats",
        section: "AUTRES PAGES",
        roles: connected,
    },
    { to: "/survivors", label: "Survivants", section: "AUTRES PAGES" },
    { to: "/login", label: "Connexion", section: "AUTRES PAGES" },
    { to: "/register", label: "Inscription", section: "AUTRES PAGES" },
    {
        to: "/verify",
        label: "Double authentification",
        section: "AUTRES PAGES",
        roles: connected,
    },
    { to: "/admin", label: "Administration", section: "Engine room", roles: ["Admin"] },
    { to: "/editor", label: "Éditeur", section: "Engine room", roles: ["Editor"] },
];

export const sidebarSections: SidebarSection[] = sections.map((title) => ({
    title,
    items: items.filter((item) => item.section === title),
}));

export function itemsForRole(role: Role): SidebarItem[] {
    return items.filter((item) => !item.roles || item.roles.includes(role));
}
