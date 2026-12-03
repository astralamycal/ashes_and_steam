export type Role = "Guest" | "User" | "Editor" | "Admin";

type SidebarItem = {
    to: string;
    label: string;
};

type SidebarSection = {
    title: string;
    items: SidebarItem[];
};

export const sidebarSections: SidebarSection[] = [
    {
        title: "COMPTOIR",
        items: [
            { to: "/", label: "Tous les articles" },
            { to: "/?category=nourriture", label: "Nourriture" },
            { to: "/?category=medecine", label: "Médecine" },
            { to: "/?category=soins", label: "Soins" },
            { to: "/?category=outils", label: "Outils" },
        ],
    },
    {
        title: "COLONIE",
        items: [
            { to: "/votes", label: "Votes" },
            { to: "/shadow-telegraph", label: "Journal" },
            { to: "/rotation-calendar", label: "Calendrier" },
            { to: "/air-quality", label: "Qualité de l'air" },
            { to: "/contact", label: "Nous écrire" },
        ],
    },
    {
        title: "AUTRES PAGES",
        items: [
            { to: "/profile", label: "Mon profil" },
            { to: "/profile/edit", label: "Modifier le profil" },
            { to: "/cart", label: "Panier" },
            { to: "/profile/purchases", label: "Mes achats" },
            { to: "/survivors", label: "Survivants" },
            { to: "/login", label: "Connexion" },
            { to: "/register", label: "Inscription" },
            { to: "/verify", label: "Double authentification" },
            { to: "/admin", label: "Administration" },
            { to: "/editor", label: "Éditeur" },
        ],
    },
];
