import { Prisma } from "../../generated/prisma/client.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { alertPriceService } from "./AlertPriceService.ts";

const productSelect = {
    id: true,
    name: true,
    unit_price: true,
    stock: true,
    image_url: true,
} as const;

const cartSelect = {
    id: true,
    products: {
        select: {
            product_id: true,
            quantity: true,
            product: { select: productSelect },
        },
    },
} as const;

type ProductRecord = Prisma.ProductGetPayload<{ select: typeof productSelect }>;
type CartRecord = Prisma.CartGetPayload<{ select: typeof cartSelect }>;
type CartItemRecord = CartRecord["products"][number];

interface CartOperations {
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

interface CartDatabase extends CartOperations {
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

export class CartServiceError extends Error {
    constructor(
        public readonly status: 400 | 404 | 409,
        public readonly code: string,
        message: string,
    ) {
        super(message);
        this.name = "CartServiceError";
    }
}

export class CartService implements CartServiceContract {
    constructor(private readonly db: CartDatabase = getPrismaClient()) {}

    async getCart(userId: number): Promise<CartSummary> {
        const cart = await this.db.cart.findUnique({
            where: { user_id: userId },
            select: cartSelect,
        });
        return this.summarizeCart(cart?.products ?? []);
    }

    addItem(userId: number, productId: number, quantity: number): Promise<CartSummary> {
        return this.db.$transaction(
            async (transaction) => {
                const product = await this.requireProduct(transaction, productId);

                this.ensureAvailableQuantity(product, quantity);

                const cart = await transaction.cart.upsert({
                    where: { user_id: userId },
                    create: { user_id: userId },
                    update: {},
                    select: { id: true },
                });

                const key = { cart_id: cart.id, product_id: productId };
                const existing = await transaction.cartProducts.findUnique({
                    where: { cart_id_product_id: key },
                });
                const newQuantity = (existing?.quantity ?? 0) + quantity;

                this.ensureAvailableQuantity(product, newQuantity);

                await transaction.cartProducts.upsert({
                    where: { cart_id_product_id: key },
                    create: { ...key, quantity: newQuantity },
                    update: { quantity: newQuantity },
                });

                return this.readCart(transaction, userId);
            },
            { isolationLevel: "Serializable" },
        );
    }

    updateItem(userId: number, productId: number, quantity: number): Promise<CartSummary> {
        return this.db.$transaction(
            async (transaction) => {
                const product = await this.requireProduct(transaction, productId);
                const cart = await this.requireCart(transaction, userId);
                const key = { cart_id: cart.id, product_id: productId };
                const existing = await transaction.cartProducts.findUnique({
                    where: { cart_id_product_id: key },
                });

                if (!existing) {
                    throw new CartServiceError(
                        404,
                        "CART_ITEM_NOT_FOUND",
                        "Item is not in the cart",
                    );
                }

                this.ensureAvailableQuantity(product, quantity);
                await transaction.cartProducts.update({
                    where: { cart_id_product_id: key },
                    data: { quantity },
                });

                return this.readCart(transaction, userId);
            },
            { isolationLevel: "Serializable" },
        );
    }

    removeItem(userId: number, productId: number): Promise<CartSummary> {
        return this.db.$transaction(
            async (transaction) => {
                const cart = await this.requireCart(transaction, userId);
                const key = { cart_id: cart.id, product_id: productId };
                const existing = await transaction.cartProducts.findUnique({
                    where: { cart_id_product_id: key },
                });

                if (!existing) {
                    throw new CartServiceError(
                        404,
                        "CART_ITEM_NOT_FOUND",
                        "Item is not in the cart",
                    );
                }

                await transaction.cartProducts.delete({ where: { cart_id_product_id: key } });
                return this.readCart(transaction, userId);
            },
            { isolationLevel: "Serializable" },
        );
    }

    private async readCart(transaction: CartOperations, userId: number): Promise<CartSummary> {
        const cart = await transaction.cart.findUnique({
            where: { user_id: userId },
            select: cartSelect,
        });
        return this.summarizeCart(cart?.products ?? []);
    }

    private async requireCart(transaction: CartOperations, userId: number): Promise<CartRecord> {
        const cart = await transaction.cart.findUnique({
            where: { user_id: userId },
            select: cartSelect,
        });
        if (!cart) {
            throw new CartServiceError(404, "CART_NOT_FOUND", "Cart does not exist");
        }
        return cart;
    }

    private async requireProduct(
        transaction: CartOperations,
        productId: number,
    ): Promise<ProductRecord> {
        const product = await transaction.product.findUnique({
            where: { id: productId },
            select: productSelect,
        });

        if (!product) {
            throw new CartServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist");
        }
        return product;
    }

    private ensureAvailableQuantity(product: ProductRecord, quantity: number): void {
        if (!Number.isSafeInteger(quantity) || quantity <= 0) {
            throw new CartServiceError(
                400,
                "INVALID_QUANTITY",
                "Quantity must be a positive integer",
            );
        }
        if (quantity > product.stock) {
            throw new CartServiceError(
                409,
                "INSUFFICIENT_STOCK",
                "Requested quantity exceeds available stock",
            );
        }
    }

    private summarizeCart(items: CartItemRecord[]): CartSummary {
        let totalCents = 0n;
        const summary = items.map(({ product, quantity }) => {
            const effectivePrice = alertPriceService.getEffectivePrice(
                product.id,
                product.unit_price,
            );
            const unitPriceCents = this.decimalToCents(effectivePrice);
            const subtotalCents = unitPriceCents * BigInt(quantity);
            totalCents += subtotalCents;
            return {
                productId: product.id,
                name: product.name,
                imageUrl: product.image_url,
                quantity,
                unitPrice: this.centsToString(unitPriceCents),
                subtotal: this.centsToString(subtotalCents),
            };
        });

        return { items: summary, total: this.centsToString(totalCents) };
    }

    private decimalToCents(value: string): bigint {
        const match = /^(-?)(\d+)\.(\d{2})$/.exec(value);
        if (!match) {
            throw new Error(`Invalid product price: ${value}`);
        }

        const cents = BigInt(match[2]) * 100n + BigInt(match[3]);
        return match[1] === "-" ? -cents : cents;
    }

    private centsToString(cents: bigint): string {
        const sign = cents < 0n ? "-" : "";
        const absolute = cents < 0n ? -cents : cents;
        return `${sign}${absolute / 100n}.${(absolute % 100n).toString().padStart(2, "0")}`;
    }
}
