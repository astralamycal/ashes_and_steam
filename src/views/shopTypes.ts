// Réponses de l'API boutique. Les champs facultatifs ne sont pas encore tous renvoyés.
export type Category = { id: number; name: string };

export type Product = {
    id: number;
    name: string;
    description: string;
    category: Category;
    unit_price: string;
    stock: number;
    image_url: string;
    like: number;
    vue: number;
    // Variation du prix sur 24 h, en %.
    trend?: number;
    likedByMe?: boolean;
};

export type CopperValue = { value: string; trend: string };

// GET /api/cart. Le stock et la catégorie des lignes ne sont pas encore renvoyés.
export type CartLine = {
    productId: number;
    name: string;
    imageUrl: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
    stock?: number;
    category?: Category;
};

export type Cart = { items: CartLine[]; total: string };

// POST /api/promo-codes/validate : remise en montant fixe de cuivre.
export type Promo = { id: number; code: string; discount: string; expiration: string };

export type PurchaseLine = { productId: number; name: string; quantity: number; unitPrice: string };

// GET et POST /api/transactions.
export type Purchase = {
    id: number;
    totalPrice: string;
    discountAmount: string;
    status: "PENDING" | "PAID" | "FAILED" | "CANCELED";
    date: string;
    products: PurchaseLine[];
};

// GET /api/auth/me : pour l'instant seulement id et role, sans solde ni coordonnées.
export type Me = {
    user: { id: number; role: string; wallet?: string; username?: string; email?: string };
};
