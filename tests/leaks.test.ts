import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";

type Secrets = Record<string, string>;

const forbiddenKeys = /^(password|password_?hash|code_?hash)$/i;
const bcryptHash = /\$2[aby]\$\d{2}\$/;

function findLeaks(payload: unknown, secrets: Secrets, path = "$"): string[] {
    if (payload !== null && typeof payload === "object") {
        return Object.entries(payload).flatMap(([key, value]) => [
            ...(forbiddenKeys.test(key) ? [`${path}.${key}: forbidden key`] : []),
            ...findLeaks(value, secrets, `${path}.${key}`),
        ]);
    }
    const text = String(payload);
    return [
        ...(bcryptHash.test(text) ? [`${path}: password hash`] : []),
        ...Object.entries(secrets)
            .filter(([, secret]) => text.includes(secret))
            .map(([label]) => `${path}: ${label}`),
    ];
}

test("the leak detector reports each kind of leak", () => {
    const secrets = { email: "victim@example.test", wallet: "7391.42" };
    assert.equal(findLeaks({ a: [{ password: "x" }] }, secrets).length, 1);
    assert.equal(findLeaks({ codeHash: "x", code_hash: "y" }, secrets).length, 2);
    assert.equal(findLeaks({ by: "victim@example.test" }, secrets).length, 1);
    assert.equal(findLeaks({ balance: 7391.42 }, secrets).length, 1);
    assert.deepEqual(findLeaks({ username: "victim", wallet: "10.00" }, secrets), []);
});

const databaseUrl = process.env.DATABASE_URL ?? "";
const isTestDatabase = /\/[^/?]*_test(\?|$)/.test(databaseUrl);

describe(
    "API responses",
    { skip: isTestDatabase ? false : "set DATABASE_URL to a database ending in _test" },
    () => {
        const run = Date.now().toString(36);
        const emailOf = (name: string) => `${name}-${run}@example.test`;
        const accounts: Record<string, any> = {};
        const secrets: Secrets = {};
        let db: any;
        let server: Server;
        let baseUrl = "";
        let decreeId = 0;

        before(async () => {
            process.env.SESSION_SECRET ??= "test-only-session-secret";
            const { default: session } = await import("express-session");
            const { createApp } = await import("../src/app.ts");
            const { createSessionMiddleware } = await import("../src/middlewares/session.ts");
            const { UserService } = await import("../src/services/auth/UserService.ts");
            const { getPrismaClient } = await import("../src/utils/PrismaClient.ts");
            db = getPrismaClient();

            const users = new UserService();
            const wallets = { caller: 11.11, victim: 7391.42, editor: 22.22, admin: 33.33 };
            const roles = { editor: "Editor", admin: "Admin" } as Record<string, any>;
            for (const [name, wallet] of Object.entries(wallets)) {
                accounts[name] = await users.createUser({
                    username: `${name}-${run}`,
                    email: emailOf(name),
                    password: "Fictitious-Password-123!",
                    wallet,
                    ...(roles[name] ? { role: roles[name] } : {}),
                });
            }

            const { victim, caller } = accounts;
            await db.user.update({
                where: { id: victim.id },
                data: {
                    two_factor_auth: {
                        create: {
                            codeHash: "ab".repeat(32),
                            expiration: new Date(Date.now() + 600_000),
                        },
                    },
                },
            });
            Object.assign(secrets, {
                "victim email": victim.email,
                "victim wallet": "7391.42",
                "victim 2FA hash": "ab".repeat(32),
            });

            // Data linking the victim to what other accounts can read.
            await db.message.create({
                data: { content: "hello", sender_id: victim.id, receiver_id: caller.id },
            });
            const decree = await db.decree.create({
                data: {
                    title: `decree-${run}`,
                    description: "fictitious decree",
                    creator_id: victim.id,
                    expiration: new Date(Date.now() + 86_400_000),
                },
            });
            decreeId = decree.id;

            const store = new session.MemoryStore();
            const secret = process.env.SESSION_SECRET;
            const parseSession = createSessionMiddleware({ store, secret });
            const app = createApp({
                sessionStore: store,
                sessionSecret: secret,
                sessionMiddleware: (req: any, res: any, next: any) =>
                    parseSession(req, res, (error?: unknown) => {
                        const account = accounts[req.headers["x-test-account"]];
                        if (!error && account) {
                            const { id, username, email, role } = account;
                            req.session.user = { id, username, email, role };
                        }
                        next(error);
                    }),
            });
            await new Promise<void>((resolve, reject) => {
                server = app.listen(0, (error) => (error ? reject(error) : resolve()));
            });
            baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
        });

        after(async () => {
            server?.close();
            if (!db) return;
            const ids = Object.values(accounts).map((account) => account.id);
            await db.message.deleteMany({ where: { sender_id: { in: ids } } });
            await db.decree.deleteMany({ where: { creator_id: { in: ids } } });
            await db.twoFactorAuth.deleteMany({ where: { user: { id: { in: ids } } } });
            await db.user.deleteMany({ where: { id: { in: ids } } });
            await db.$disconnect();
        });

        async function get(path: string, account?: string) {
            const response = await fetch(`${baseUrl}${path}`, {
                headers: account ? { "x-test-account": account } : {},
            });
            return { status: response.status, body: await response.json() };
        }

        async function assertNoLeak(path: string, account: string | undefined, hidden: Secrets) {
            const { status, body } = await get(path, account);
            // An error response would pass the leak check without proving anything.
            assert.equal(status, 200, `${account ?? "guest"} ${path} returned ${status}`);
            assert.deepEqual(findLeaks(body, hidden), [], `${account ?? "guest"} ${path}`);
        }

        test("the test session is really authenticated", async () => {
            const { status, body } = await get("/me", "caller");
            assert.equal(status, 200);
            assert.equal(body.data.email, emailOf("caller"));
        });

        test("guest routes", async (t) => {
            const paths = [
                "/health",
                "/products",
                "/categories",
                "/events",
                "/decrees",
                `/decrees/${decreeId}`,
                `/decrees/${decreeId}/votes`,
                "/logs",
                "/air",
                "/copper-values",
            ];
            for (const path of paths) {
                await t.test(path, () => assertNoLeak(path, undefined, secrets));
            }
        });

        test("user routes", async (t) => {
            const paths = [
                "/auth/me",
                "/me",
                "/me/export",
                "/cart",
                "/products/liked",
                "/entries",
                "/transactions",
            ];
            for (const path of paths) {
                await t.test(path, () => assertNoLeak(path, "caller", secrets));
            }
        });

        test("editor routes", () => assertNoLeak("/messages", "editor", secrets));

        // Admins may see e-mails and balances, never hashes.
        test("admin routes", async (t) => {
            const hidden = { "victim 2FA hash": secrets["victim 2FA hash"] };
            const paths = [
                "/admin/users",
                `/admin/users/${accounts.victim.id}`,
                "/admin/transactions",
                "/admin/promo-codes",
            ];
            for (const path of paths) {
                await t.test(path, () => assertNoLeak(path, "admin", hidden));
            }
        });
    },
);
