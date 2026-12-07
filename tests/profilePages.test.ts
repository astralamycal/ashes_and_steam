import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import EditProfilePage from "../src/views/pages/EditProfilePage.tsx";
import { loadProfile, ProfileDetails } from "../src/views/pages/ProfilePage.tsx";
import PurchasesPage, { PurchaseList } from "../src/views/pages/PurchasesPage.tsx";

const render = (element: ReactElement) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, element));

test("the profile loads and displays account data from the current-user API", async () => {
    const user = {
        username: "robin",
        email: "robin@example.test",
        role: "User",
        wallet: "128.00",
        twoFactorEnabled: true,
    };
    let requestPath: RequestInfo | URL | undefined;
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        requestPath = input;
        return new Response(JSON.stringify({ data: { user } }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    });

    const profile = await loadProfile(() => assert.fail("Authenticated user was redirected"));
    assert.equal(requestPath, "/api/auth/me");
    assert.deepEqual(profile, {
        username: "robin",
        email: "robin@example.test",
        role: "User",
        balance: "128.00",
        twoFactorEnabled: true,
    });

    const html = render(createElement(ProfileDetails, { profile }));
    assert.match(html, /My profile/);
    assert.match(html, /robin/);
    assert.match(html, /robin@example\.test/);
    assert.match(html, /User/);
    assert.match(html, /128\.00 Cu/);
    assert.match(html, /Enabled/);
    assert.match(html, /href="\/profile\/edit"/);
    assert.match(html, /href="\/profile\/purchases"/);
});

test("the profile redirects a guest response to login", async () => {
    mock.method(
        globalThis,
        "fetch",
        async () =>
            new Response(JSON.stringify({ data: { user: { role: "Guest" } } }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            }),
    );
    let redirectPath: string | undefined;

    const profile = await loadProfile((path) => {
        redirectPath = path;
    });

    assert.equal(profile, null);
    assert.equal(redirectPath, "/login");
});

test("the profile redirects a 401 response to login", async () => {
    mock.method(
        globalThis,
        "fetch",
        async () =>
            new Response(
                JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "Login required" } }),
                { status: 401, headers: { "Content-Type": "application/json" } },
            ),
    );
    let redirectPath: string | undefined;

    const profile = await loadProfile((path) => {
        redirectPath = path;
    });

    assert.equal(profile, null);
    assert.equal(redirectPath, "/login");
});

test("missing profile fields are shown as unavailable instead of using mock data", async () => {
    mock.method(
        globalThis,
        "fetch",
        async () =>
            new Response(JSON.stringify({ data: { user: { id: 12, role: "User" } } }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            }),
    );

    const profile = await loadProfile(() => assert.fail("Authenticated user was redirected"));
    assert.ok(profile);
    const html = render(createElement(ProfileDetails, { profile }));

    assert.match(html, /Not available/);
    assert.match(html, /Not provided/);
    assert.doesNotMatch(html, /robin|128/);
});

test("each order adds up its item quantities", () => {
    const html = render(createElement(PurchasesPage));

    assert.match(html, /Order no\. 0012/);
    assert.match(html, /3 items/);
    assert.match(html, /1 item /);
});

test("an account without purchases gets an empty message", () => {
    const html = render(createElement(PurchaseList, { purchases: [] }));

    assert.match(html, /No purchases yet/);
    assert.doesNotMatch(html, /<ul/);
});

test("account deletion asks for a 2FA code before confirming", () => {
    const html = render(createElement(EditProfilePage));

    assert.match(html, /<dialog[\s\S]*name="code"[\s\S]*<\/dialog>/);
    assert.match(html, /<button type="button"[^>]*>Delete my account/);
});
