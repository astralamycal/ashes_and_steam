import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import { Prisma } from "../generated/prisma/client.ts";
import { apiErrorHandler } from "../src/middlewares/errors.ts";
import { createApiRouter } from "../src/routers/API.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import type { ProductServiceContract } from "../src/services/catalog/product.types.ts";
import { createProductSchema, updateProductSchema } from "../src/shared/schemas/product.schema.ts";

type Role = "Guest" | "User" | "Editor" | "Admin";
type ProductRecord = Awaited<ReturnType<ProductServiceContract["getProduct"]>>;

interface ErrorBody {
    error?: { code?: string; message?: string; details?: unknown[] };
}

const validProduct = {
    name: "Steam valve",
    description: "A brass valve",
    categoryId: 1,
    unitPrice: "25.50",
    stock: 4,
    imageUrl: "https://example.com/steam-valve.png",
};

function createProductServiceSpy(failWith?: ApiServiceError) {
    const record = {
        id: 1,
        name: validProduct.name,
        description: validProduct.description,
        category_id: validProduct.categoryId,
        category: { id: validProduct.categoryId, name: "Tools" },
        unit_price: new Prisma.Decimal(validProduct.unitPrice),
        stock: validProduct.stock,
        image_url: validProduct.imageUrl,
        like: 0,
        vue: 0,
    } as ProductRecord;
    const calls: string[] = [];

    const track = (name: string) => async () => {
        calls.push(name);
        if (failWith) {
            throw failWith;
        }
        return record;
    };

    const service: ProductServiceContract = {
        listProducts: async () => [await track("listProducts")()],
        listLikedProducts: async () => [await track("listLikedProducts")()],
        getProduct: track("getProduct"),
        getProductPriceHistory: async () => {
            calls.push("getProductPriceHistory");
            if (failWith) {
                throw failWith;
            }
            return [];
        },
        createProduct: track("createProduct"),
        updateProduct: track("updateProduct"),
        deleteProduct: track("deleteProduct"),
    };
    return { service, calls };
}

async function callApi(
    service: ProductServiceContract,
    role: Role,
    method: string,
    path: string,
    body?: unknown,
) {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        Object.assign(req, { session: role === "Guest" ? {} : { user: { id: 1, role } } });
        next();
    });
    app.use("/api", createApiRouter({ products: service }));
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
        const payload = (await response.json().catch(() => ({}))) as ErrorBody;
        return { status: response.status, error: payload.error };
    } finally {
        server.closeAllConnections();
        server.close();
    }
}

const writeRequests = [
    ["POST", "/api/products", validProduct],
    ["PATCH", "/api/products/1", { stock: 3 }],
    ["DELETE", "/api/products/1", undefined],
] as const;

for (const [role, status, code] of [
    ["Guest", 401, "UNAUTHENTICATED"],
    ["User", 403, "FORBIDDEN"],
] as const) {
    test(`${role} cannot create, update or delete a product`, async () => {
        for (const [method, path, body] of writeRequests) {
            const { service, calls } = createProductServiceSpy();

            const response = await callApi(service, role, method, path, body);

            assert.equal(response.status, status, `${method} ${path}`);
            assert.equal(response.error?.code, code, `${method} ${path}`);
            assert.deepEqual(calls, [], `${method} ${path} must not reach the service`);
        }
    });
}

for (const role of ["Editor", "Admin"] as const) {
    test(`${role} reaches the service on every product write route`, async () => {
        const expectedCalls = ["createProduct", "updateProduct", "deleteProduct"];

        for (const [index, [method, path, body]] of writeRequests.entries()) {
            const { service, calls } = createProductServiceSpy();

            const response = await callApi(service, role, method, path, body);

            assert.equal(response.status, index === 0 ? 201 : 200, `${method} ${path}`);
            assert.deepEqual(calls, [expectedCalls[index]], `${method} ${path}`);
        }
    });
}

test("a guest can read the product list and a single product", async () => {
    const { service, calls } = createProductServiceSpy();

    const list = await callApi(service, "Guest", "GET", "/api/products");
    const detail = await callApi(service, "Guest", "GET", "/api/products/1");

    assert.equal(list.status, 200);
    assert.equal(detail.status, 200);
    assert.deepEqual(calls, ["listProducts", "getProduct"]);
});

test("an unknown product id is answered with 404 PRODUCT_NOT_FOUND", async () => {
    const { service } = createProductServiceSpy(
        new ApiServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist"),
    );

    const response = await callApi(service, "Guest", "GET", "/api/products/999");

    assert.equal(response.status, 404);
    assert.equal(response.error?.code, "PRODUCT_NOT_FOUND");
    assert.equal(response.error?.message, "Product does not exist");
});

test("a business conflict from the service is answered with its own status", async () => {
    const { service } = createProductServiceSpy(
        new ApiServiceError(409, "PRODUCT_NAME_TAKEN", "Product name already exists"),
    );

    const response = await callApi(service, "Admin", "POST", "/api/products", validProduct);

    assert.equal(response.status, 409);
    assert.equal(response.error?.code, "PRODUCT_NAME_TAKEN");
});

test("an invalid product id is rejected before reaching the service", async () => {
    for (const invalidId of ["abc", "0", "-1", "1.5", "2147483648"]) {
        const { service, calls } = createProductServiceSpy();

        const response = await callApi(service, "Guest", "GET", `/api/products/${invalidId}`);

        assert.equal(response.status, 400, invalidId);
        assert.equal(response.error?.code, "VALIDATION_ERROR", invalidId);
        assert.deepEqual(calls, [], invalidId);
    }
});

test("an Admin request with an unknown field is rejected before reaching the service", async () => {
    const { service, calls } = createProductServiceSpy();

    const response = await callApi(service, "Admin", "POST", "/api/products", {
        ...validProduct,
        like: 9999,
    });

    assert.equal(response.status, 400);
    assert.equal(response.error?.code, "VALIDATION_ERROR");
    assert.ok(response.error?.details?.length);
    assert.deepEqual(calls, []);
});

test("createProductSchema accepts a valid product", () => {
    assert.equal(createProductSchema.safeParse(validProduct).success, true);
});

test("createProductSchema rejects invalid prices, stock, urls and unknown keys", () => {
    const invalidInputs = [
        { unitPrice: "10.005" },
        { unitPrice: "-5.00" },
        { stock: -1 },
        { imageUrl: "not-a-url" },
        { name: "   " },
        { like: 9999 },
    ];

    for (const invalid of invalidInputs) {
        const result = createProductSchema.safeParse({ ...validProduct, ...invalid });
        assert.equal(result.success, false, JSON.stringify(invalid));
    }
});

test("updateProductSchema accepts a partial update and rejects an empty one", () => {
    assert.equal(updateProductSchema.safeParse({ stock: 3 }).success, true);
    assert.equal(updateProductSchema.safeParse({}).success, false);
});
