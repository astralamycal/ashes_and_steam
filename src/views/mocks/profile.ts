// Données fictives, nommées comme dans le schéma Prisma. À remplacer par les appels à l'API.
export const profile = {
    username: "robin",
    email: "robin@example.test",
    role: "User",
    wallet: 128,
    twoFactorEnabled: true,
};

export type Order = {
    id: number;
    date: string;
    total_price: number;
    products: { quantity: number }[];
};

export const orders: Order[] = [
    { id: 12, date: "2026-12-02", total_price: 96, products: [{ quantity: 2 }, { quantity: 1 }] },
    { id: 9, date: "2026-12-01", total_price: 12, products: [{ quantity: 1 }] },
    { id: 4, date: "2026-11-30", total_price: 143, products: [{ quantity: 5 }] },
];
