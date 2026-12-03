// Données fictives, nommées comme dans le schéma Prisma. À remplacer par les appels à l'API.
export type Decree = {
    id: number;
    title: string;
    description: string;
    expiration: string;
    open: boolean;
    // Résultats et vote du compte connecté, que le back renverra avec le détail.
    yes: number;
    no: number;
    myVote: boolean | null;
};

export const decrees: Decree[] = [
    {
        id: 1,
        title: "Plant 20 trees on Market Square",
        description: "Trees would give shade and filter part of the dust.",
        expiration: "2026-12-20",
        open: true,
        yes: 12,
        no: 5,
        myVote: null,
    },
    {
        id: 2,
        title: "Change the library opening hours",
        description: "Open in the evening instead of the morning.",
        expiration: "2026-12-15",
        open: true,
        yes: 8,
        no: 9,
        myVote: true,
    },
    {
        id: 3,
        title: "Install a bike shelter near the town hall",
        description: "A covered shelter protects bikes from acid rain.",
        expiration: "2026-11-28",
        open: false,
        yes: 37,
        no: 13,
        myVote: true,
    },
    {
        id: 4,
        title: "Create a shared garden",
        description: "Turn the old car park into vegetable plots.",
        expiration: "2026-11-20",
        open: false,
        yes: 14,
        no: 21,
        myVote: null,
    },
];
