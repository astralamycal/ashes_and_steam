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
