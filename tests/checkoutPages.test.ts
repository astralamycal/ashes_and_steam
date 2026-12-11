import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/layout/sidebarItems.ts";
import CheckoutPage, { Payment } from "../src/views/pages/shop/CheckoutPage.tsx";
import OrderConfirmedPage, { OrderConfirmed } from "../src/views/pages/shop/OrderConfirmedPage.tsx";
import type { Cart, Purchase } from "../src/views/api/shopTypes.ts";

const cart: Cart = {
    total: "102.00",
    items: [
        {
            productId: 1,
            name: "Gas mask",
            imageUrl: "",
            quantity: 1,
            unitPrice: "42.00",
            subtotal: "42.00",
        },
    ],
};

const order: Purchase = {
    id: 13,
    totalPrice: "92.00",
    discountAmount: "10.00",
    status: "PAID",
    date: "2026-12-07T09:00:00.000Z",
    products: [{ productId: 1, name: "Gas mask", quantity: 2, unitPrice: "46.00" }],
};

const inRouter = (element: ReturnType<typeof createElement>) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, element));

const payment = (props: Partial<Parameters<typeof Payment>[0]> = {}) =>
    inRouter(createElement(Payment, { cart, paying: false, onPay: () => {}, ...props }));

const asGuest = (page: ComponentType, path: string, url: string) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [url] },
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: "Guest" satisfies Role }) },
                    createElement(Route, { path, element: createElement(page) }),
                ),
            ),
        ),
    );

test("a guest can neither pay nor read an order", () => {
    assert.equal(asGuest(CheckoutPage, "checkout", "/checkout"), "");
    assert.equal(asGuest(OrderConfirmedPage, "orders/:id/confirmed", "/orders/13/confirmed"), "");
});

test("copper is the only payment method and no card number is asked", () => {
    const html = payment();

    assert.equal(html.match(/type="radio"/g)?.length, 1);
    assert.doesNotMatch(html, /type="password"/);
    assert.match(html, /Payer 102 Cu/);
    assert.doesNotMatch(html, /cc-number|Card number|Bank card/);
});

test("the discount of the promo code shows in the order", () => {
    const promo = { id: 1, code: "STEAM10", discount: "10.00", expiration: "2027-01-01" };
    const html = payment({ promo });

    assert.match(html, /Réduction \(STEAM10\)<\/dt><dd class="cart-discount">−10 Cu/);
    assert.match(html, /Payer 92 Cu/);
});

test("a balance too low blocks the payment, an unknown balance does not", () => {
    assert.match(payment({ wallet: "10.00" }), /<button type="submit"[^>]*disabled/);
    assert.doesNotMatch(payment(), /<button type="submit"[^>]*disabled/);
    assert.match(payment({ wallet: "128.00" }), /Solde : 128 Cu → 26 Cu/);
});

test("payment is locked while it is sent and shows the server error", () => {
    assert.match(payment({ paying: true }), /<button type="submit"[^>]*disabled/);
    assert.match(payment({ error: "Stock insuffisant" }), /role="alert"[^>]*>Stock insuffisant/);
});

test("the confirmation shows the order and links to its invoice", () => {
    const html = inRouter(createElement(OrderConfirmed, { order }));

    assert.match(html, /Commande n° 0013 acceptée/);
    assert.match(html, /class="button button-primary" href="\/orders\/13\/invoice"/);
    assert.match(html, /Retour au comptoir/);
    assert.match(html, /Suivre mes achats/);
    assert.match(html, /Gas mask · 2 × 46 Cu = 92 Cu/);
    assert.doesNotMatch(html, /Solde actuel|e-mail/);
});

test("the confirmation adds the balance when the API sends them", () => {
    const html = inRouter(createElement(OrderConfirmed, { order, wallet: "36.00" }));

    assert.match(html, /Solde actuel<\/dt><dd>36 Cu/);
});
