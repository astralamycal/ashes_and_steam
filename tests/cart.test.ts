import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { CartService } from "../src/services/checkout/CartService.ts";

interface TestProduct {
    id: number;
    name: string;
    image_url: string;
    stock: number;
    unit_price: Prisma.Decimal;
}

function createCartDatabase(initialProducts: TestProduct[]) {
    const products = new Map(initialProducts.map((product) => [product.id, product]));
    const quantities = new Map<number, number>();
    let cartId: number | undefined;
    let cartUserId: number | undefined;

    const operations = {
        cart: {
            findUnique: async ({ where }: { where: { user_id: number } }) => {
                if (cartId === undefined || cartUserId !== where.user_id) {
                    return null;
                }

                return {
                    id: cartId,
                    products: [...quantities.entries()].flatMap(([productId, quantity]) => {
                        const product = products.get(productId);
                        return product ? [{ product_id: productId, quantity, product }] : [];
                    }),
                };
            },
            upsert: async ({
                where,
                create,
            }: {
                where: { user_id: number };
                create: { user_id: number };
            }) => {
                if (cartId === undefined || cartUserId !== where.user_id) {
                    cartId = 1;
                    cartUserId = create.user_id;
                }
                return { id: cartId };
            },
        },
        product: {
            findUnique: async ({ where }: { where: { id: number } }) =>
                products.get(where.id) ?? null,
        },
        cartProducts: {
            findUnique: async ({
                where,
            }: {
                where: { cart_id_product_id: { cart_id: number; product_id: number } };
            }) => {
                const quantity = quantities.get(where.cart_id_product_id.product_id);
                return quantity === undefined ? null : { quantity };
            },
            upsert: async ({
                where,
                create,
                update,
            }: {
                where: { cart_id_product_id: { cart_id: number; product_id: number } };
                create: { product_id: number; quantity: number };
                update: { quantity: number };
            }) => {
                const productId = where.cart_id_product_id.product_id;
                quantities.set(
                    productId,
                    quantities.has(productId) ? update.quantity : create.quantity,
                );
            },
            update: async ({
                where,
                data,
            }: {
                where: { cart_id_product_id: { cart_id: number; product_id: number } };
                data: { quantity: number };
            }) => {
                quantities.set(where.cart_id_product_id.product_id, data.quantity);
            },
            delete: async ({
                where,
            }: {
                where: { cart_id_product_id: { cart_id: number; product_id: number } };
            }) => {
                quantities.delete(where.cart_id_product_id.product_id);
            },
        },
    };

    return {
        ...operations,
        $transaction: async <T>(callback: (transaction: typeof operations) => Promise<T>) =>
            callback(operations),
        setPrice(productId: number, price: string) {
            const product = products.get(productId);
            assert.ok(product);
            products.set(productId, { ...product, unit_price: new Prisma.Decimal(price) });
        },
    };
}

function product(price: string, stock = 10): TestProduct {
    return {
        id: 17,
        name: "Copper cup",
        image_url: "/images/copper-cup.png",
        stock,
        unit_price: new Prisma.Decimal(price),
    };
}

test("cart total uses the current product price when the price changes", async () => {
    const database = createCartDatabase([product("10.00")]);
    const cart = new CartService(database);

    await cart.addItem(42, 17, 2);
    assert.equal((await cart.getCart(42)).total, "20.00");

    database.setPrice(17, "12.34");
    const updatedCart = await cart.getCart(42);

    assert.equal(updatedCart.items[0]?.unitPrice, "12.34");
    assert.equal(updatedCart.items[0]?.subtotal, "24.68");
    assert.equal(updatedCart.total, "24.68");
});

test("adding or changing a cart quantity cannot exceed current stock", async () => {
    const database = createCartDatabase([product("2.50", 3)]);
    const cart = new CartService(database);

    await cart.addItem(42, 17, 2);
    await assert.rejects(cart.addItem(42, 17, 2), {
        code: "INSUFFICIENT_STOCK",
    });
    await assert.rejects(cart.updateItem(42, 17, 4), {
        code: "INSUFFICIENT_STOCK",
    });

    assert.equal((await cart.getCart(42)).items[0]?.quantity, 2);
});
