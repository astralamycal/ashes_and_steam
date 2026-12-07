import { Prisma } from "../../generated/prisma/client.ts";

export interface CheckoutProduct {
    id: number;
    name: string;
    unitPrice: string;
    stock: number;
}

export interface CheckoutPromoCode {
    id: number;
    code: string;
    discount: string;
    expiration: Date;
    active: boolean;
    authorized_users: { id: number }[];
}

interface CheckoutScenario {
    products: CheckoutProduct[];
    cartItems: { productId: number; quantity: number }[];
    wallet: string;
    promoCodes?: CheckoutPromoCode[];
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

const notUsed = async (): Promise<never> => {
    throw new Error("Not used by checkout");
};

export function createCheckoutDatabase(scenario: CheckoutScenario) {
    const products = new Map(scenario.products.map((product) => [product.id, { ...product }]));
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
        $transaction: async <T>(callback: (transaction: typeof operations) => Promise<T>) =>
            callback(operations),
        walletBalance: () => wallet.toFixed(2),
        stockOf: (productId: number) => products.get(productId)?.stock,
        cartLineCount: () => cartItems.length,
        createdTransactions: () => createdTransactions,
    };
}
