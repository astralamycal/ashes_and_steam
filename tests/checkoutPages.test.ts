import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/sidebarItems.ts";
import { orders, profile } from "../src/views/mocks/profile.ts";
import { applyPromo, cartLines, checkout, products, promo } from "../src/views/mocks/shop.ts";
import CheckoutPage from "../src/views/pages/CheckoutPage.tsx";
import OrderConfirmedPage from "../src/views/pages/OrderConfirmedPage.tsx";

const render = (page: ComponentType, path: string, url: string, role: Role = "User") =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [url] },
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: role }) },
                    createElement(Route, { path, element: createElement(page) }),
                ),
            ),
        ),
    );

const payment = (role?: Role) => render(CheckoutPage, "checkout", "/checkout", role);
const confirmed = (id: number, role?: Role) =>
    render(OrderConfirmedPage, "orders/:id/confirmed", `/orders/${id}/confirmed`, role);

// Les tests partagent la donnée fictive et s'enchaînent dans l'ordre.
test("a guest can neither pay nor read an order", () => {
    assert.match(payment("Guest"), /Log in to pay/);
    assert.doesNotMatch(confirmed(12, "Guest"), /Filtering flask/);
});

test("paying with copper asks for the password and never for card numbers", () => {
    const html = payment();

    assert.match(html, /type="password"/);
    assert.match(html, /Pay 102 CPR/);
    assert.doesNotMatch(html, /cc-number|Card number/);
});

test("a balance too low blocks copper but leaves the card", () => {
    profile.wallet = 10;

    assert.equal(checkout("copper"), null);
    assert.equal(cartLines.length, 3);
    assert.equal(profile.wallet, 10);
    // La carte est alors proposée d'office.
    assert.doesNotMatch(payment(), /type="password"|<button[^>]*type="submit"[^>]*disabled/);
    profile.wallet = 128;
});

test("a copper order debits the wallet, takes the stock and empties the cart", () => {
    applyPromo("STEAM10");
    const order = checkout("copper");

    assert.equal(order?.id, 13);
    assert.equal(order?.totalPrice, "92.00");
    assert.equal(order?.discountAmount, "10.00");
    assert.equal(profile.wallet, 36);
    assert.equal(products[0].stock, 11);
    assert.equal(cartLines.length, 0);
    assert.equal(promo.applied, null);
    assert.equal(orders[0], order);
    assert.equal(checkout("copper"), null);
    assert.match(payment(), /nothing to pay/);
});

test("the confirmation shows the order, an unknown one the error page", () => {
    assert.match(confirmed(13), /Order no\. 0013 accepted/);
    assert.match(confirmed(13), /href="\/orders\/13\/invoice"/);
    assert.match(confirmed(999), /Page not found/);
});

test("a card order leaves the copper untouched", () => {
    cartLines.push({ productId: 1, quantity: 1 });

    assert.equal(checkout("card")?.paymentMethod, "card");
    assert.equal(profile.wallet, 36);
});
