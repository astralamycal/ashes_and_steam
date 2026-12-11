import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import { Prisma } from "../generated/prisma/client.ts";
import { apiErrorHandler } from "../src/middlewares/errors.ts";
import { createApiRouter } from "../src/routers/API.ts";
import {
    TransactionService,
    type TransactionServiceContract,
} from "../src/services/checkout/TransactionService.ts";

type Role = "Guest" | "User" | "Editor" | "Admin";

interface CheckoutProduct {
    id: number;
    name: string;
    unitPrice: string;
    stock: number;
}

interface CheckoutPromoCode {
    id: number;
    code: string;
    discount: string;
    expiration: Date;
    active: boolean;
    authorized_users: { id: number }[];
}

interface CreatedTransaction {
    user_id: number;
    total_price: string;
    discountAmount: string;
    promo_code_id: number | null;
    status: "PAID";
    products: {
        create: { product_id: number; quantity: number; unitPrice: string }[];
    };
}

interface ApiBody {
    data?: unknown;
    error?: { code?: string; message?: string };
}

const userId = 42;

const notUsed = async (): Promise<never> => {
    throw new Error("Not used by checkout");
};

function createCheckoutDatabase(scenario: {
    products: CheckoutProduct[];
    cartItems: { productId: number; quantity: number }[];
    wallet: string;
    promoCodes?: CheckoutPromoCode[];
}) {
    let products = new Map(scenario.products.map((item) => [item.id, { ...item }]));
    const promoCodes = scenario.promoCodes ?? [];
    const createdTransactions: CreatedTransaction[] = [];
    let cartItems = [...scenario.cartItems];
    let wallet = new Prisma.Decimal(scenario.wallet);

    const operations = {
        cart: {
            findUnique: async () => ({
                id: 1,
                products: cartItems.flatMap((item) => {
                    const product = products.get(item.productId);
                    return product
                        ? [
                              {
                                  product_id: item.productId,
                                  quantity: item.quantity,
                                  product: {
                                      id: product.id,
                                      name: product.name,
                                      unit_price: new Prisma.Decimal(product.unitPrice),
                                      stock: product.stock,
                                  },
                              },
                          ]
                        : [];
                }),
            }),
        },
        cartProducts: {
            deleteMany: async () => {
                const count = cartItems.length;
                cartItems = [];
                return { count };
            },
        },
        user: {
            findUnique: async () => ({
                wallet,
                promo_code_id: null,
                authorized_code: [],
            }),
            updateMany: async ({
                where,
                data,
            }: {
                where: { wallet: { gte: string } };
                data: { wallet: { decrement: string } };
            }) => {
                if (wallet.lt(where.wallet.gte)) {
                    return { count: 0 };
                }
                wallet = wallet.minus(data.wallet.decrement);
                return { count: 1 };
            },
        },
        product: {
            updateMany: async ({
                where,
                data,
            }: {
                where: { id: number; stock: { gte: number } };
                data: { stock: { decrement: number } };
            }) => {
                const product = products.get(where.id);
                if (!product || product.stock < where.stock.gte) {
                    return { count: 0 };
                }
                product.stock -= data.stock.decrement;
                return { count: 1 };
            },
        },
        promoCode: {
            findUnique: async ({ where }: { where: { code: string } }) => {
                const found = promoCodes.find((item) => item.code === where.code);
                return found
                    ? {
                          id: found.id,
                          discount: new Prisma.Decimal(found.discount),
                          expiration: found.expiration,
                          active: found.active,
                          authorized_users: found.authorized_users,
                      }
                    : null;
            },
        },
        transaction: {
            findMany: notUsed,
            findUnique: notUsed,
            count: notUsed,
            create: async ({ data }: { data: CreatedTransaction }) => {
                createdTransactions.push(data);
                return {
                    id: createdTransactions.length,
                    total_price: new Prisma.Decimal(data.total_price),
                    discountAmount: new Prisma.Decimal(data.discountAmount),
                    status: data.status,
                    date: new Date(),
                    products: data.products.create.map((line) => ({
                        product_id: line.product_id,
                        quantity: line.quantity,
                        unitPrice: new Prisma.Decimal(line.unitPrice),
                        product: { name: products.get(line.product_id)?.name ?? "" },
                    })),
                };
            },
        },
    };

    return {
        ...operations,
        // Rolls back mutated state when a transaction callback throws, matching database atomicity.
        $transaction: async <T>(callback: (transaction: typeof operations) => Promise<T>) => {
            const walletSnapshot = wallet;
            const cartSnapshot = [...cartItems];
            const productsSnapshot = new Map(
                [...products.entries()].map(([id, item]) => [id, { ...item }]),
            );
            try {
                return await callback(operations);
            } catch (error) {
                wallet = walletSnapshot;
                cartItems = cartSnapshot;
                products = productsSnapshot;
                throw error;
            }
        },
        walletBalance: () => wallet.toFixed(2),
        stockOf: (productId: number) => products.get(productId)?.stock,
        cartLineCount: () => cartItems.length,
        createdTransactions: () => createdTransactions,
    };
}

async function callTransactionRoute(
    service: TransactionServiceContract,
    role: Role,
    method: string,
    path: string,
    body?: unknown,
) {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        Object.assign(req, {
            session: role === "Guest" ? {} : { user: { id: userId, role } },
        });
        next();
    });
    app.use("/api", createApiRouter({ transactions: service }));
    app.use(apiErrorHandler);

    const server = app.listen(0);
    await once(server, "listening");
    try {
        const { port } = server.address() as AddressInfo;
        const response = await fetch(`http://127.0.0.1:${port}${path}`, {
            method,
            headers: { "content-type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const payload = (await response.json().catch(() => ({}))) as ApiBody;
        return { status: response.status, body: payload };
    } finally {
        server.closeAllConnections();
        server.close();
    }
}

test("checkout succeeds, debits wallet, decrements stock and clears the cart", async () => {
    const database = createCheckoutDatabase({
        products: [{ id: 1, name: "Steam gauge", unitPrice: "15.00", stock: 6 }],
        cartItems: [{ productId: 1, quantity: 2 }],
        wallet: "50.00",
    });

    const purchase = await new TransactionService(database).checkout(userId, {});

    assert.equal(purchase.totalPrice, "30.00");
    assert.equal(purchase.status, "PAID");
    assert.equal(database.walletBalance(), "20.00");
    assert.equal(database.stockOf(1), 4);
    assert.equal(database.cartLineCount(), 0);
    assert.equal(database.createdTransactions().length, 1);
});

test("insufficient funds fails with 409 and leaves wallet and stock unchanged", async () => {
    const database = createCheckoutDatabase({
        products: [{ id: 1, name: "Steam gauge", unitPrice: "25.00", stock: 5 }],
        cartItems: [{ productId: 1, quantity: 2 }],
        wallet: "40.00",
    });

    await assert.rejects(new TransactionService(database).checkout(userId, {}), {
        status: 409,
        code: "INSUFFICIENT_FUNDS",
    });

    assert.equal(database.walletBalance(), "40.00");
    assert.equal(database.stockOf(1), 5);
    assert.equal(database.cartLineCount(), 1);
    assert.equal(database.createdTransactions().length, 0);
});

test("insufficient stock fails with 409 and leaves wallet and stock unchanged", async () => {
    const database = createCheckoutDatabase({
        products: [{ id: 1, name: "Steam gauge", unitPrice: "10.00", stock: 1 }],
        cartItems: [{ productId: 1, quantity: 2 }],
        wallet: "100.00",
    });

    await assert.rejects(new TransactionService(database).checkout(userId, {}), {
        status: 409,
        code: "INSUFFICIENT_STOCK",
    });

    assert.equal(database.walletBalance(), "100.00");
    assert.equal(database.stockOf(1), 1);
    assert.equal(database.cartLineCount(), 1);
    assert.equal(database.createdTransactions().length, 0);
});

test("POST /api/transactions rejects guests with 401 and creates a purchase for authenticated users", async () => {
    const database = createCheckoutDatabase({
        products: [{ id: 1, name: "Steam gauge", unitPrice: "12.00", stock: 4 }],
        cartItems: [{ productId: 1, quantity: 1 }],
        wallet: "30.00",
    });
    const service = new TransactionService(database);

    const guestResponse = await callTransactionRoute(
        service,
        "Guest",
        "POST",
        "/api/transactions",
        {},
    );
    assert.equal(guestResponse.status, 401);
    assert.equal(guestResponse.body.error?.code, "UNAUTHENTICATED");

    const userResponse = await callTransactionRoute(
        service,
        "User",
        "POST",
        "/api/transactions",
        {},
    );
    assert.equal(userResponse.status, 201);
    assert.equal(database.walletBalance(), "18.00");
    assert.equal(database.stockOf(1), 3);
});
