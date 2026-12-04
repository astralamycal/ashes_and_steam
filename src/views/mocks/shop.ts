// Données fictives au format des réponses de l'API. À remplacer par les appels à /api.
import { fromCents, lineTotal, toCents } from "../money.ts";
import { orders, profile, type Order } from "./profile.ts";

export type Product = {
    id: number;
    name: string;
    description: string;
    category: { id: number; name: string };
    unit_price: string;
    stock: number;
    image_url: string;
    like: number;
    vue: number;
    // Pas encore renvoyés par l'API : variation sur 24 h (en %) et like du compte connecté.
    trend: number;
    likedByMe: boolean;
};

const food = { id: 1, name: "Food" };
const medicine = { id: 2, name: "Medicine" };
const care = { id: 3, name: "Care" };
const tools = { id: 4, name: "Tools" };

export const categories = [food, medicine, care, tools];

export const copperRate = 0.98;

function product(
    id: number,
    name: string,
    category: Product["category"],
    unit_price: string,
    stock: number,
    like: number,
    trend: number,
    description: string,
): Product {
    const image_url = `https://placehold.co/640x480?text=${encodeURIComponent(name)}`;
    const vue = like * 3;
    return {
        id,
        name,
        description,
        category,
        unit_price,
        stock,
        image_url,
        like,
        vue,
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

export const cartLines: { productId: number; quantity: number }[] = [
    { productId: 1, quantity: 1 },
    { productId: 5, quantity: 2 },
    { productId: 3, quantity: 4 },
];

// Comme le back, refuse une quantité supérieure au stock.
export function addToCart(productId: number, quantity = 1): boolean {
    const stock = products.find((item) => item.id === productId)?.stock ?? 0;
    const line = cartLines.find((item) => item.productId === productId);
    const total = (line?.quantity ?? 0) + quantity;
    if (total > stock) return false;

    if (line) line.quantity = total;
    else cartLines.push({ productId, quantity });
    return true;
}

export function updateQuantity(productId: number, quantity: number): boolean {
    const stock = products.find((item) => item.id === productId)?.stock ?? 0;
    const line = cartLines.find((item) => item.productId === productId);
    if (!line || !Number.isInteger(quantity) || quantity < 1 || quantity > stock) return false;

    line.quantity = quantity;
    return true;
}

export function removeFromCart(productId: number) {
    const index = cartLines.findIndex((item) => item.productId === productId);
    if (index !== -1) cartLines.splice(index, 1);
}

// La remise du back est un montant fixe.
const promoCodes = [{ code: "STEAM10", discount: "10.00" }];
export const promo: { applied: (typeof promoCodes)[number] | null } = { applied: null };

export function applyPromo(code: string): boolean {
    const found = promoCodes.find((item) => item.code === code.trim().toUpperCase());
    if (found) promo.applied = found;
    return Boolean(found);
}

// Même forme que GET /api/cart (items, total), complétée par la remise calculée au paiement.
export function getCart() {
    const items = cartLines.flatMap(({ productId, quantity }) => {
        const item = products.find((entry) => entry.id === productId);
        if (!item) return [];
        const { name, image_url: imageUrl, unit_price: unitPrice, stock, category } = item;
        const subtotal = lineTotal(unitPrice, quantity);
        return [{ productId, name, imageUrl, quantity, unitPrice, subtotal, stock, category }];
    });
    const subtotal = items.reduce((sum, item) => sum + toCents(item.subtotal), 0);
    const discount = Math.min(toCents(promo.applied?.discount ?? "0"), subtotal);

    return {
        items,
        subtotal: fromCents(subtotal),
        discount: fromCents(discount),
        total: fromCents(subtotal - discount),
    };
}

export type CartLine = ReturnType<typeof getCart>["items"][number];

// Comme POST /api/transactions : tout est vérifié avant la moindre écriture.
export function checkout(paymentMethod: Order["paymentMethod"]): Order | null {
    const { items, discount, total } = getCart();
    if (items.length === 0 || items.some((item) => item.quantity > item.stock)) return null;

    const balance = toCents(profile.wallet.toFixed(2));
    const debit = paymentMethod === "copper" ? toCents(total) : 0;
    if (debit > balance) return null;

    const order: Order = {
        id: Math.max(0, ...orders.map((item) => item.id)) + 1,
        date: new Date().toISOString(),
        status: "PAID",
        paymentMethod,
        totalPrice: total,
        discountAmount: discount,
        products: items.map(({ productId, name, quantity, unitPrice }) => ({
            productId,
            name,
            quantity,
            unitPrice,
        })),
    };

    profile.wallet = Number(fromCents(balance - debit));
    for (const { productId, quantity } of items) {
        products.find((item) => item.id === productId)!.stock -= quantity;
    }
    orders.unshift(order);
    cartLines.length = 0;
    promo.applied = null;
    return order;
}

export function toggleLike(productId: number) {
    const item = products.find((entry) => entry.id === productId);
    if (!item) return;
    item.likedByMe = !item.likedByMe;
    item.like += item.likedByMe ? 1 : -1;
}

// Pas encore de route : 7 jours de prix fictifs, cohérents avec le prix et la tendance du jour.
export function priceHistory({ unit_price, trend }: Product) {
    const price = Number(unit_price);
    const yesterday = price / (1 + trend / 100);
    return [0.92, 0.94, 0.98, 0.97, 1.01, 1, price / yesterday].map((factor, day) => ({
        price: (yesterday * factor).toFixed(2),
        created_at: `2026-12-0${day + 1}T12:00:00.000Z`,
    }));
}
