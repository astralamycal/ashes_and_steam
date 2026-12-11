import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import { Prisma } from "../generated/prisma/client.ts";
import { apiErrorHandler } from "../src/middlewares/errors.ts";
import { createApiRouter } from "../src/routers/API.ts";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import { setPriceRefresher } from "../src/services/economy/pricing.ts";
import {
    ProductLikeService,
    type ProductLikeServiceContract,
} from "../src/services/catalog/ProductLikeService.ts";

interface LikeKey {
    product_id: number;
    user_id: number;
}

interface LikeLookup {
    where: { product_id_user_id: LikeKey };
}

const productId = 1;
const userId = 42;

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError("database error", {
        code,
        clientVersion: "test",
    });
}

function createLikeDatabase(options: { productIds?: number[]; raceOnCreate?: boolean } = {}) {
    const products = new Map((options.productIds ?? [productId]).map((id) => [id, 0]));
    let storedLikes: LikeKey[] = [];

    const isSameKey = (a: LikeKey, b: LikeKey) =>
        a.product_id === b.product_id && a.user_id === b.user_id;

    const operations = {
        product: {
            findUnique: async ({ where }: { where: { id: number } }) => {
                const like = products.get(where.id);
                return like === undefined ? null : { id: where.id, like };
            },
            update: async ({ where, data }: { where: { id: number }; data: { like: number } }) => {
                products.set(where.id, data.like);
                return { id: where.id, like: data.like };
            },
        },
        productLike: {
            findUnique: async ({ where }: LikeLookup) =>
                storedLikes.some((like) => isSameKey(like, where.product_id_user_id))
                    ? { id: 1 }
                    : null,
            create: async ({ data }: { data: LikeKey }) => {
                if (options.raceOnCreate) {
                    throw knownError("P2002");
                }
                storedLikes.push(data);
                return { id: storedLikes.length };
            },
            delete: async ({ where }: LikeLookup) => {
                storedLikes = storedLikes.filter(
                    (like) => !isSameKey(like, where.product_id_user_id),
                );
                return { id: 1 };
            },
            count: async ({ where }: { where: { product_id: number } }) =>
                storedLikes.filter((like) => like.product_id === where.product_id).length,
        },
    };

    return {
        ...operations,
        $transaction: async <T>(callback: (transaction: typeof operations) => Promise<T>) =>
            callback(operations),
        storedLikes: () => storedLikes,
        productLikeCount: (id: number) => products.get(id),
    };
}

test("likeProduct stores the like and updates the product counter", async () => {
    const database = createLikeDatabase();

    const state = await new ProductLikeService(database).likeProduct(productId, userId);

    assert.deepEqual(state, { productId, likes: 1, liked: true });
    assert.deepEqual(database.storedLikes(), [{ product_id: productId, user_id: userId }]);
    assert.equal(database.productLikeCount(productId), 1);
});

test("liking and unliking a product ask for its price to be refreshed", async () => {
    const targets: unknown[] = [];
    setPriceRefresher(async (target) => {
        targets.push(target);
        return [];
    });
    try {
        const service = new ProductLikeService(createLikeDatabase());
        await service.likeProduct(productId, userId);
        await service.unlikeProduct(productId, userId);
        assert.deepEqual(targets, [[productId], [productId]]);
    } finally {
        setPriceRefresher();
    }
});

test("likeProduct called twice by the same user keeps a single like", async () => {
    const database = createLikeDatabase();
    const service = new ProductLikeService(database);

    await service.likeProduct(productId, userId);
    const state = await service.likeProduct(productId, userId);

    assert.deepEqual(state, { productId, likes: 1, liked: true });
    assert.equal(database.storedLikes().length, 1);
});

test("likes from two users are counted separately", async () => {
    const database = createLikeDatabase();
    const service = new ProductLikeService(database);

    await service.likeProduct(productId, userId);
    const state = await service.likeProduct(productId, 43);

    assert.equal(state.likes, 2);
    assert.equal(database.productLikeCount(productId), 2);
});

test("likeProduct answers ALREADY_LIKED when a concurrent like wins the race", async () => {
    const database = createLikeDatabase({ raceOnCreate: true });

    await assert.rejects(new ProductLikeService(database).likeProduct(productId, userId), {
        status: 409,
        code: "ALREADY_LIKED",
    });

    assert.equal(database.storedLikes().length, 0);
});

test("unlikeProduct removes the like and updates the product counter", async () => {
    const database = createLikeDatabase();
    const service = new ProductLikeService(database);
    await service.likeProduct(productId, userId);
    await service.likeProduct(productId, 43);

    const state = await service.unlikeProduct(productId, userId);

    assert.deepEqual(state, { productId, likes: 1, liked: false });
    assert.deepEqual(database.storedLikes(), [{ product_id: productId, user_id: 43 }]);
    assert.equal(database.productLikeCount(productId), 1);
});

test("unlikeProduct rejects a user who never liked the product", async () => {
    const database = createLikeDatabase();
    const service = new ProductLikeService(database);
    await service.likeProduct(productId, 43);

    await assert.rejects(service.unlikeProduct(productId, userId), {
        status: 404,
        code: "LIKE_NOT_FOUND",
    });

    assert.equal(database.storedLikes().length, 1);
});

test("liking or unliking an unknown product answers PRODUCT_NOT_FOUND", async () => {
    const database = createLikeDatabase();
    const service = new ProductLikeService(database);

    await assert.rejects(service.likeProduct(999, userId), { code: "PRODUCT_NOT_FOUND" });
    await assert.rejects(service.unlikeProduct(999, userId), { code: "PRODUCT_NOT_FOUND" });

    assert.equal(database.storedLikes().length, 0);
});

type Role = "Guest" | "User" | "Editor" | "Admin";

interface ResponseBody {
    data?: unknown;
    error?: { code?: string; message?: string };
}

const sessionUserId = 7;

function createLikeServiceSpy(failWith?: ApiServiceError) {
    const calls: { method: string; productId: number; userId: number }[] = [];

    const track = (method: string) => async (id: number, user: number) => {
        calls.push({ method, productId: id, userId: user });
        if (failWith) {
            throw failWith;
        }
        return { productId: id, likes: 1, liked: method === "likeProduct" };
    };

    const service: ProductLikeServiceContract = {
        likeProduct: track("likeProduct"),
        unlikeProduct: track("unlikeProduct"),
    };
    return { service, calls };
}

async function callLikeRoute(
    service: ProductLikeServiceContract,
    role: Role,
    method: "POST" | "DELETE",
    path: string,
) {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        Object.assign(req, {
            session: role === "Guest" ? {} : { user: { id: sessionUserId, role } },
        });
        next();
    });
    app.use("/api", createApiRouter({ productLikes: service }));
    app.use(apiErrorHandler);

    const server = app.listen(0);
    await once(server, "listening");
    try {
        const { port } = server.address() as AddressInfo;
        const response = await fetch(`http://127.0.0.1:${port}${path}`, { method });
        const body = (await response.json().catch(() => ({}))) as ResponseBody;
        return { status: response.status, body };
    } finally {
        server.closeAllConnections();
        server.close();
    }
}

test("a guest cannot like or unlike and never reaches the service", async () => {
    for (const method of ["POST", "DELETE"] as const) {
        const { service, calls } = createLikeServiceSpy();

        const response = await callLikeRoute(service, "Guest", method, "/api/products/5/likes");

        assert.equal(response.status, 401, method);
        assert.equal(response.body.error?.code, "UNAUTHENTICATED", method);
        assert.deepEqual(calls, [], method);
    }
});

for (const role of ["User", "Editor", "Admin"] as const) {
    test(`${role} likes and unlikes with the id taken from the session`, async () => {
        const { service, calls } = createLikeServiceSpy();

        const like = await callLikeRoute(service, role, "POST", "/api/products/5/likes");
        const unlike = await callLikeRoute(service, role, "DELETE", "/api/products/5/likes");

        assert.equal(like.status, 200);
        assert.deepEqual(like.body.data, { productId: 5, likes: 1, liked: true });
        assert.equal(unlike.status, 200);
        assert.deepEqual(unlike.body.data, { productId: 5, likes: 1, liked: false });
        assert.deepEqual(calls, [
            { method: "likeProduct", productId: 5, userId: sessionUserId },
            { method: "unlikeProduct", productId: 5, userId: sessionUserId },
        ]);
    });
}

test("an invalid product id is rejected before reaching the service", async () => {
    for (const invalidId of ["abc", "0", "-1", "1.5", "2147483648"]) {
        const { service, calls } = createLikeServiceSpy();

        const response = await callLikeRoute(
            service,
            "User",
            "POST",
            `/api/products/${invalidId}/likes`,
        );

        assert.equal(response.status, 400, invalidId);
        assert.equal(response.body.error?.code, "VALIDATION_ERROR", invalidId);
        assert.deepEqual(calls, [], invalidId);
    }
});

test("service business errors are answered with their own status and code", async () => {
    const cases = [
        ["POST", new ApiServiceError(409, "ALREADY_LIKED", "Product is already liked")],
        ["DELETE", new ApiServiceError(404, "LIKE_NOT_FOUND", "Product like does not exist")],
        ["POST", new ApiServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist")],
    ] as const;

    for (const [method, failure] of cases) {
        const { service } = createLikeServiceSpy(failure);

        const response = await callLikeRoute(service, "User", method, "/api/products/5/likes");

        assert.equal(response.status, failure.status, failure.code);
        assert.equal(response.body.error?.code, failure.code);
        assert.equal(response.body.error?.message, failure.message);
    }
});
