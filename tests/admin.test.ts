import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import { Prisma } from "../generated/prisma/client.ts";
import { apiErrorHandler } from "../src/middlewares/errors.ts";
import { createApiRouter } from "../src/routers/API.ts";
import type { AdminTransactionServiceContract } from "../src/services/admin/AdminTransactionService.ts";
import type { AdminUserServiceContract } from "../src/services/admin/AdminUserService.ts";
import type { CategoryServiceContract } from "../src/services/catalog/CategoryService.ts";
import type { PromoCodeServiceContract } from "../src/services/checkout/PromoCodeService.ts";

type Role = "Guest" | "User" | "Editor" | "Admin";

interface ErrorBody {
    error?: { code?: string; message?: string };
}

function createAdminSpies() {
    const calls: string[] = [];

    const adminUsers: AdminUserServiceContract = {
        listUsers: async () => {
            calls.push("adminUsers.listUsers");
            return { users: [], total: 0 };
        },
        getUser: async (id) => {
            calls.push(`adminUsers.getUser:${id}`);
            return {
                id,
                username: "admin",
                email: "admin@example.test",
                role: "Admin",
                wallet: new Prisma.Decimal("0.00"),
            };
        },
        createUser: async (input) => {
            calls.push(`adminUsers.createUser:${input.username}`);
            return {
                id: 2,
                username: input.username,
                email: input.email,
                role: input.role ?? "User",
                wallet: new Prisma.Decimal(input.wallet ?? 0),
            };
        },
        updateUser: async (_actorId, id) => {
            calls.push(`adminUsers.updateUser:${id}`);
            return {
                id,
                username: "updated",
                email: "updated@example.test",
                role: "User",
                wallet: new Prisma.Decimal("0.00"),
            };
        },
        deleteUser: async (_actorId, id) => {
            calls.push(`adminUsers.deleteUser:${id}`);
            return {
                id,
                username: "deleted",
                email: "deleted@example.test",
                role: "User",
                wallet: new Prisma.Decimal("0.00"),
            };
        },
    };

    const adminTransactions: AdminTransactionServiceContract = {
        getStats: async () => {
            calls.push("adminTransactions.getStats");
            return { sales: [], promoUses: [] };
        },
        listTransactions: async () => {
            calls.push("adminTransactions.listTransactions");
            return { transactions: [], total: 0 };
        },
        getTransaction: async (id) => {
            calls.push(`adminTransactions.getTransaction:${id}`);
            return {
                id,
                totalPrice: "10.00",
                discountAmount: "0.00",
                status: "PAID",
                date: new Date("2026-01-01T00:00:00Z"),
                user: { id: 1, username: "user", email: "user@example.test", role: "User" },
                products: [],
            };
        },
    };

    const promoCodes: PromoCodeServiceContract = {
        listPromoCodes: async () => {
            calls.push("promoCodes.listPromoCodes");
            return [];
        },
        createPromoCode: async (input) => {
            calls.push(`promoCodes.createPromoCode:${input.code}`);
            return {
                id: 1,
                code: input.code,
                discount: new Prisma.Decimal(input.discount),
                expiration: new Date(input.expiration),
                active: input.active ?? true,
            };
        },
        updatePromoCode: async (id) => {
            calls.push(`promoCodes.updatePromoCode:${id}`);
            return {
                id,
                code: "SAVE5",
                discount: new Prisma.Decimal("5.00"),
                expiration: new Date("2027-01-01T00:00:00Z"),
                active: true,
            };
        },
        validatePromoCode: async (code) => {
            calls.push(`promoCodes.validatePromoCode:${code}`);
            return {
                id: 1,
                code,
                discount: "5.00",
                expiration: new Date("2027-01-01T00:00:00Z"),
            };
        },
    };

    const categories: CategoryServiceContract = {
        listCategories: async () => {
            calls.push("categories.listCategories");
            return [];
        },
        createCategory: async (input) => {
            calls.push(`categories.createCategory:${input.name}`);
            return { id: 1, name: input.name };
        },
        updateCategory: async (id, input) => {
            calls.push(`categories.updateCategory:${id}`);
            return { id, name: input.name ?? "Updated" };
        },
        deleteCategory: async (id) => {
            calls.push(`categories.deleteCategory:${id}`);
            return { id, name: "Deleted" };
        },
    };

    return {
        calls,
        services: { adminUsers, adminTransactions, promoCodes, categories },
    };
}

async function callAdminRoute(role: Role, method: string, path: string, body?: unknown) {
    const { calls, services } = createAdminSpies();
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        Object.assign(req, {
            session: role === "Guest" ? {} : { user: { id: 1, role } },
        });
        next();
    });
    app.use("/api", createApiRouter(services));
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
        return { status: response.status, error: payload.error, calls };
    } finally {
        server.closeAllConnections();
        server.close();
    }
}

const adminEndpoints: readonly [string, string, unknown?][] = [
    ["GET", "/api/admin/users"],
    ["GET", "/api/admin/users/1"],
    [
        "POST",
        "/api/admin/users",
        {
            username: "newuser",
            email: "newuser@example.test",
            password: "strong-password-123",
            role: "User",
        },
    ],
    ["PATCH", "/api/admin/users/1", { role: "Editor" }],
    ["DELETE", "/api/admin/users/1"],
    ["GET", "/api/admin/transactions"],
    ["GET", "/api/admin/transactions/1"],
    ["GET", "/api/admin/transactions/stats"],
    ["GET", "/api/admin/promo-codes"],
    [
        "POST",
        "/api/admin/promo-codes",
        {
            code: "STEAM10",
            discount: "10.00",
            expiration: "2027-12-31T00:00:00.000Z",
            active: true,
        },
    ],
    ["PATCH", "/api/admin/promo-codes/1", { active: false }],
    ["POST", "/api/admin/categories", { name: "Boilers" }],
    ["PATCH", "/api/admin/categories/1", { name: "Turbines" }],
    ["DELETE", "/api/admin/categories/1"],
];

test("User receives 403 on every /api/admin/* route and never reaches services", async () => {
    for (const [method, path, body] of adminEndpoints) {
        const response = await callAdminRoute("User", method, path, body);

        assert.equal(response.status, 403, `${method} ${path}`);
        assert.equal(response.error?.code, "FORBIDDEN", `${method} ${path}`);
        assert.deepEqual(response.calls, [], `${method} ${path} must not reach service`);
    }
});

test("Admin can reach /api/admin/* list and creation endpoints", async () => {
    const checks: readonly [string, string, number, unknown?][] = [
        ["GET", "/api/admin/users", 200],
        ["GET", "/api/admin/transactions", 200],
        ["GET", "/api/admin/transactions/stats", 200],
        ["GET", "/api/admin/promo-codes", 200],
        [
            "POST",
            "/api/admin/promo-codes",
            201,
            {
                code: "STEAM10",
                discount: "10.00",
                expiration: "2027-12-31T00:00:00.000Z",
                active: true,
            },
        ],
        ["POST", "/api/admin/categories", 201, { name: "Boilers" }],
    ];

    for (const [method, path, expectedStatus, body] of checks) {
        const response = await callAdminRoute("Admin", method, path, body);

        assert.equal(response.status, expectedStatus, `${method} ${path}`);
        assert.equal(response.calls.length, 1, `${method} ${path}`);
    }
});
