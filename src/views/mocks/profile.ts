// Données fictives, nommées comme dans le schéma Prisma. À remplacer par les appels à l'API.
export const profile = {
    username: "robin",
    email: "robin@example.test",
    role: "User",
    wallet: 128,
    twoFactorEnabled: true,
};

// Même forme que GET /api/transactions.
export type Order = {
    id: number;
    date: string;
    status: "PENDING" | "PAID" | "FAILED" | "CANCELED";
    // Pas dans l'API : le back ne gère encore que le cuivre.
    paymentMethod: "copper" | "card";
    totalPrice: string;
    discountAmount: string;
    products: { productId: number; name: string; quantity: number; unitPrice: string }[];
};

const paid = { status: "PAID", paymentMethod: "copper", discountAmount: "0.00" } as const;

export const orders: Order[] = [
    {
        ...paid,
        id: 12,
        date: "2026-12-02T09:42:00.000Z",
        totalPrice: "96.00",
        products: [
            { productId: 2, name: "Filtering flask", quantity: 2, unitPrice: "31.00" },
            { productId: 4, name: "Dynamo lamp", quantity: 1, unitPrice: "34.00" },
        ],
    },
    {
        ...paid,
        id: 9,
        date: "2026-12-01T17:05:00.000Z",
        totalPrice: "12.00",
        products: [{ productId: 3, name: "Canned beans", quantity: 1, unitPrice: "12.00" }],
    },
    {
        ...paid,
        id: 4,
        date: "2026-11-30T11:20:00.000Z",
        totalPrice: "143.00",
        products: [{ productId: 7, name: "Wrench", quantity: 5, unitPrice: "28.60" }],
    },
];
