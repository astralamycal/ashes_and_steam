import { Prisma } from "../../../generated/prisma/client.ts";

export const productSelect = {
    id: true,
    name: true,
    unit_price: true,
    stock: true,
    image_url: true,
} as const;

export const cartSelect = {
    id: true,
    products: {
        select: {
            product_id: true,
            quantity: true,
            product: { select: productSelect },
        },
    },
} as const;

export type ProductRecord = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

export type CartRecord = Prisma.CartGetPayload<{ select: typeof cartSelect }>;

export type CartItemRecord = CartRecord["products"][number];

export interface CartOperations {
    cart: {
        findUnique(args: {
            where: { user_id: number };
            select: typeof cartSelect;
        }): Promise<CartRecord | null>;

        upsert(args: {
            where: { user_id: number };
            create: { user_id: number };
            update: Record<string, never>;
            select: { id: true };
        }): Promise<{ id: number }>;
    };

    product: {
        findUnique(args: {
            where: { id: number };
            select: typeof productSelect;
        }): Promise<ProductRecord | null>;
    };

    cartProducts: {
        findUnique(args: {
            where: { cart_id_product_id: { cart_id: number; product_id: number } };
        }): Promise<{ quantity: number } | null>;

        upsert(args: {
            where: { cart_id_product_id: { cart_id: number; product_id: number } };
            create: { cart_id: number; product_id: number; quantity: number };
            update: { quantity: number };
        }): Promise<unknown>;

        update(args: {
            where: { cart_id_product_id: { cart_id: number; product_id: number } };
            data: { quantity: number };
        }): Promise<unknown>;

        delete(args: {
            where: { cart_id_product_id: { cart_id: number; product_id: number } };
        }): Promise<unknown>;
    };
}

export interface CartDatabase extends CartOperations {
    $transaction<T>(
        callback: (transaction: CartOperations) => Promise<T>,
        options: { isolationLevel: "Serializable" },
    ): Promise<T>;
}

export interface CartItem {
    productId: number;
    name: string;
    imageUrl: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
}

export interface CartSummary {
    items: CartItem[];
    total: string;
}

export interface CartServiceContract {
    getCart(userId: number): Promise<CartSummary>;
    addItem(userId: number, productId: number, quantity: number): Promise<CartSummary>;
    updateItem(userId: number, productId: number, quantity: number): Promise<CartSummary>;
    removeItem(userId: number, productId: number): Promise<CartSummary>;
}
