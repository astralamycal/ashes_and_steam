import assert from "node:assert/strict";
import { test } from "node:test";
import { ProductService } from "../src/services/ProductService.ts";

function prismaError(code: string): Error {
    return Object.assign(new Error(`Prisma error ${code}`), { code });
}

function createFakePrisma() {
    const products: Array<any> = [];
    let nextId = 1;

    function findProduct(where: any) {
        return products.find((product) =>
            Object.entries(where).every(([key, value]) => product[key] === value),
        );
    }

    return {
        product: {
            create: async ({ data }: any) => {
                if (products.some((product) => product.name === data.name)) {
                    throw prismaError("P2002");
                }
                const product = { id: nextId++, like: 0, vue: 0, ...data };
                products.push(product);
                return { ...product };
            },
            findMany: async () => products.map((product) => ({ ...product })),
            findUnique: async ({ where }: any) => {
                const product = findProduct(where);
                return product ? { ...product } : null;
            },
            update: async ({ where, data }: any) => {
                const product = findProduct(where);
                if (!product) {
                    throw prismaError("P2025");
                }
                for (const [key, value] of Object.entries(data)) {
                    product[key] =
                        typeof value === "object" && value !== null && "increment" in value
                            ? product[key] + (value as { increment: number }).increment
                            : value;
                }
                return { ...product };
            },
            delete: async ({ where }: any) => {
                const index = products.findIndex((product) =>
                    Object.entries(where).every(([key, value]) => product[key] === value),
                );
                if (index === -1) {
                    throw prismaError("P2025");
                }
                return { ...products.splice(index, 1)[0] };
            },
        },
    };
}

const productData = {
    name: "T-shirt noir",
    description: "Coton bio",
    unit_price: 19.99,
    stock: 50,
    image_url: "https://example.com/tshirt.jpg",
};

test("createProduct persists a product with zero likes and views", async () => {
    const productService = new ProductService(createFakePrisma());

    const created = await productService.createProduct(productData);

    assert.equal(created.id, 1);
    assert.equal(created.like, 0);
    assert.equal(created.vue, 0);
    assert.deepEqual(await productService.getProductById(created.id), created);
});

test("createProduct rejects a duplicate name with a 409", async () => {
    const productService = new ProductService(createFakePrisma());
    await productService.createProduct(productData);

    await assert.rejects(productService.createProduct(productData), {
        name: "ApiError",
        status: 409,
        code: "PRODUCT_ALREADY_EXISTS",
    });
});

test("updateProduct, deleteProduct, likeProduct and viewProduct reject a missing id with a 404", async () => {
    const productService = new ProductService(createFakePrisma());
    const expected = { name: "ApiError", status: 404, code: "PRODUCT_NOT_FOUND" };

    await assert.rejects(productService.updateProduct(42, { stock: 1 }), expected);
    await assert.rejects(productService.deleteProduct(42), expected);
    await assert.rejects(productService.likeProduct(42), expected);
    await assert.rejects(productService.viewProduct(42), expected);
});

test("likeProduct and viewProduct increment their counters by one", async () => {
    const productService = new ProductService(createFakePrisma());
    const created = await productService.createProduct(productData);

    const liked = await productService.likeProduct(created.id);
    const viewed = await productService.viewProduct(created.id);

    assert.equal(liked.like, 1);
    assert.equal(viewed.vue, 1);
});

test("unknown errors are rethrown untouched", async () => {
    const failure = new Error("connection lost");
    const productService = new ProductService({
        product: {
            ...createFakePrisma().product,
            create: async () => {
                throw failure;
            },
        },
    });

    await assert.rejects(productService.createProduct(productData), failure);
});
