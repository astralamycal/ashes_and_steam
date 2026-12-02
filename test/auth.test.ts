import assert from "node:assert/strict";
import express from "express";
import session from "express-session";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { roleAccessError } from "../src/middlewares/auth.ts";
import { createSessionMiddleware } from "../src/middlewares/session.ts";

let server: Server;
let sessionUrl: string;

before(async () => {
    const app = express();
    app.set("trust proxy", 1);
    app.use(
        createSessionMiddleware({
            store: new session.MemoryStore(),
            secret: "session-cookie-test-secret",
            secureCookie: true,
        }),
    );
    app.get("/session", (req, res) => {
        req.session.user = { id: 1, role: "User" };
        res.json({ data: { authenticated: true } });
    });

    server = app.listen(0);
    await new Promise<void>((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
        throw new Error("The test server did not start on a TCP port");
    }
    sessionUrl = `http://127.0.0.1:${address.port}/session`;
});

after(async () => {
    await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
    });
});

test("each authenticated role passes its own role check", () => {
    for (const role of ["User", "Editor", "Admin"] as const) {
        assert.equal(roleAccessError(role, [role]), undefined);
    }
});

test("a guest is allowed only when Guest is explicitly permitted", () => {
    assert.equal(roleAccessError(undefined, ["Guest"]), undefined);
    assert.equal(roleAccessError(undefined, ["User"])?.status, 401);
});

test("an authenticated user without the required role receives 403", () => {
    assert.equal(roleAccessError("User", ["Editor"])?.status, 403);
});

test("session cookies are HttpOnly, Secure, and SameSite=Lax", async () => {
    const response = await fetch(sessionUrl, {
        headers: { "x-forwarded-proto": "https" },
    });
    const cookie = response.headers.get("set-cookie");

    assert.equal(response.status, 200);
    assert.match(cookie ?? "", /HttpOnly/i);
    assert.match(cookie ?? "", /Secure/i);
    assert.match(cookie ?? "", /SameSite=Lax/i);
});
