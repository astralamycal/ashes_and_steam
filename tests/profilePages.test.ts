import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import EditProfilePage from "../src/views/pages/account/EditProfilePage.tsx";
import { loadEditableProfile } from "../src/views/pages/account/editProfile.ts";
import { loadProfile, ProfileDetails } from "../src/views/pages/account/ProfilePage.tsx";
import PurchasesPage, {
    loadPurchases,
    PurchaseList,
} from "../src/views/pages/account/PurchasesPage.tsx";
import type { Purchase } from "../src/views/api/shopTypes.ts";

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
    assert.equal(requestPath, "/api/me");
    assert.deepEqual(profile, {
        username: "robin",
        email: "robin@example.test",
        role: "User",
        balance: "128.00",
        twoFactorEnabled: true,
    });

    const html = render(createElement(ProfileDetails, { profile }));
    assert.match(html, /Mon profil/);
    assert.match(html, /robin/);
    assert.match(html, /robin@example\.test/);
    assert.match(html, /Utilisateur/);
    assert.match(html, /128 Cu/);
    assert.match(html, /Activée/);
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

    assert.match(html, /Non disponible/);
    assert.match(html, /Non renseignée/);
    assert.doesNotMatch(html, /robin|128/);
});

test("the edit profile page loads account details from the authenticated-user API", async () => {
    const requestPaths: string[] = [];
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        const path = String(input);
        requestPaths.push(path);
        const data =
            path === "/api/auth/me"
                ? { user: { id: 1, role: "User" } }
                : {
                      id: 1,
                      username: "robin",
                      email: "robin@example.test",
                      role: "User",
                      wallet: "128.00",
                      twoFactorEnabled: false,
                  };
        return new Response(JSON.stringify({ data }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    });

    const profile = await loadEditableProfile(() =>
        assert.fail("Authenticated user was redirected"),
    );

    assert.deepEqual(requestPaths, ["/api/auth/me", "/api/me"]);
    assert.deepEqual(profile, { username: "robin", email: "robin@example.test" });
});

test("the edit profile page redirects a guest to login", async () => {
    mock.method(
        globalThis,
        "fetch",
        async () =>
            new Response(
                JSON.stringify({ data: { user: { username: "", email: "", role: "Guest" } } }),
                { status: 200, headers: { "Content-Type": "application/json" } },
            ),
    );
    let redirectPath: string | undefined;

    const profile = await loadEditableProfile((path) => {
        redirectPath = path;
    });

    assert.equal(profile, null);
    assert.equal(redirectPath, "/login");
});

test("the edit profile page redirects if its profile request returns 401", async () => {
    const requestPaths: string[] = [];
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        const path = String(input);
        requestPaths.push(path);
        if (path === "/api/auth/me") {
            return new Response(JSON.stringify({ data: { user: { id: 1, role: "User" } } }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        }

        return new Response(
            JSON.stringify({
                error: { code: "UNAUTHENTICATED", message: "Authentication required" },
            }),
            { status: 401, headers: { "Content-Type": "application/json" } },
        );
    });
    let redirectPath: string | undefined;

    const profile = await loadEditableProfile((path) => {
        redirectPath = path;
    });

    assert.equal(profile, null);
    assert.equal(redirectPath, "/login");
    assert.deepEqual(requestPaths, ["/api/auth/me", "/api/me"]);
});

test("purchases load from the transactions API after checking the session", async () => {
    const purchase: Purchase = {
        id: 12,
        date: "2026-12-02T09:42:00.000Z",
        status: "PAID",
        totalPrice: "96.00",
        discountAmount: "0.00",
        products: [
            { productId: 2, name: "Filtering flask", quantity: 2, unitPrice: "31.00" },
            { productId: 4, name: "Dynamo lamp", quantity: 1, unitPrice: "34.00" },
        ],
    };
    const requestPaths: string[] = [];
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        const path = String(input);
        requestPaths.push(path);
        const data =
            path === "/api/auth/me"
                ? { user: { username: "robin", email: "robin@example.test", role: "User" } }
                : { transactions: [purchase], total: 1 };
        return new Response(JSON.stringify({ data }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    });

    const purchases = await loadPurchases(() => assert.fail("Authenticated user was redirected"));

    assert.deepEqual(requestPaths, ["/api/auth/me", "/api/transactions"]);
    assert.deepEqual(purchases, [purchase]);
    const html = render(createElement(PurchaseList, { purchases: purchases ?? [] }));
    assert.match(html, /3 (?:items|articles)/);
    assert.match(html, /96 Cu/);
    assert.match(html, /href="\/orders\/12\/invoice"/);
});

test("purchases redirect a guest to login without requesting transactions", async () => {
    let requestPath: RequestInfo | URL | undefined;
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        requestPath = input;
        return new Response(
            JSON.stringify({ data: { user: { username: "", email: "", role: "Guest" } } }),
            { status: 200, headers: { "Content-Type": "application/json" } },
        );
    });
    let redirectPath: string | undefined;

    const purchases = await loadPurchases((path) => {
        redirectPath = path;
    });

    assert.equal(purchases, null);
    assert.equal(redirectPath, "/login");
    assert.equal(requestPath, "/api/auth/me");
});

test("each order adds up its item quantities", () => {
    const purchases: Purchase[] = [
        {
            id: 12,
            date: "2026-12-02T09:42:00.000Z",
            status: "PAID",
            totalPrice: "96.00",
            discountAmount: "0.00",
            products: [
                { productId: 2, name: "Filtering flask", quantity: 2, unitPrice: "31.00" },
                { productId: 4, name: "Dynamo lamp", quantity: 1, unitPrice: "34.00" },
            ],
        },
        {
            id: 9,
            date: "2026-12-01T17:05:00.000Z",
            status: "PAID",
            totalPrice: "12.00",
            discountAmount: "0.00",
            products: [{ productId: 3, name: "Canned beans", quantity: 1, unitPrice: "12.00" }],
        },
    ];
    const html = render(createElement(PurchaseList, { purchases }));

    assert.match(html, /Commande n°0012/);
    assert.match(html, /3 articles/);
    assert.match(html, /1 article</);
});

test("purchases show a loading message before the API response is available", () => {
    const html = render(createElement(PurchasesPage));

    assert.match(html, /Chargement des achats/);
});

test("an account without purchases gets an empty message", () => {
    const html = render(createElement(PurchaseList, { purchases: [] }));

    assert.match(html, /Aucun achat pour le moment/);
    assert.doesNotMatch(html, /<ul/);
});

test("edit profile initially shows a loading state instead of mock account data", () => {
    const html = render(createElement(EditProfilePage));

    assert.match(html, /Chargement de votre profil/);
    assert.match(html, /<dialog[\s\S]*<\/dialog>/);
});
