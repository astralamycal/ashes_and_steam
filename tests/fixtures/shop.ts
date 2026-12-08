// Articles fictifs au format des réponses de GET /api/products, pour les tests.

export type Product = {
    id: number;
    name: string;
    description: string;
    categoryId: number;
    category: { id: number; name: string };
    unitPrice: string;
    stock: number;
    imageUrl: string;
    likeCount: number;
    viewCount: number;
    // Pas encore renvoyés par l'API : variation sur 24 h (en %) et like du compte connecté.
    trend: number;
    likedByMe: boolean;
};

const food = { id: 1, name: "Food" };
const medicine = { id: 2, name: "Medicine" };
const care = { id: 3, name: "Care" };
const tools = { id: 4, name: "Tools" };

export const categories = [food, medicine, care, tools];

function product(
    id: number,
    name: string,
    category: Product["category"],
    unitPrice: string,
    stock: number,
    likeCount: number,
    trend: number,
    description: string,
): Product {
    const imageUrl = `https://placehold.co/640x480?text=${encodeURIComponent(name)}`;
    const viewCount = likeCount * 3;
    return {
        id,
        name,
        description,
        categoryId: category.id,
        category,
        unitPrice,
        stock,
        imageUrl,
        likeCount,
        viewCount,
        trend,
        likedByMe: false,
    };
}

export const products: Product[] = [
    product(
        1,
        "Gas mask",
        medicine,
        "42.00",
        12,
        128,
        3.1,
        "Twin-cartridge filter against sulfur and ash.",
    ),
    product(2, "Filtering flask", care, "31.00", 20, 97, 1.9, "Cleans rainwater while you walk."),
    product(3, "Canned beans", food, "6.00", 60, 85, -1.2, "Keeps for years in a dry shelter."),
    product(4, "Dynamo lamp", tools, "37.00", 9, 74, 2.2, "Crank it for light, no fuel needed."),
    product(
        5,
        "Iodine tablets",
        medicine,
        "18.00",
        3,
        66,
        8.4,
        "A box of tablets for fallout days.",
    ),
    product(
        6,
        "Freeze-dried ration",
        food,
        "9.00",
        40,
        52,
        -0.6,
        "A full meal, just add hot water.",
    ),
    product(7, "Wrench", tools, "25.00", 15, 41, 0, "Fits the colony's valves and pipes."),
    product(8, "Sulfur filter", medicine, "55.00", 0, 38, 4, "Spare cartridge for the gas mask."),
];
