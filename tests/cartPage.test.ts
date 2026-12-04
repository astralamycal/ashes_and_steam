import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/sidebarItems.ts";
import {
    applyPromo,
    cartLines,
    getCart,
    removeFromCart,
    updateQuantity,
} from "../src/views/mocks/shop.ts";
import CartPage from "../src/views/pages/CartPage.tsx";

const cart = (role: Role = "User") =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: role }) },
                    createElement(Route, { index: true, element: createElement(CartPage) }),
                ),
            ),
        ),
    );

// Les tests partagent le panier fictif et s'enchaînent dans l'ordre.
test("a guest is invited to log in", () => {
    assert.match(cart("Guest"), /Log in to see your cart/);
    assert.doesNotMatch(cart("Guest"), /<table/);
});

test("the cart lists its lines and totals", () => {
    assert.equal(getCart().total, "102.00");
    assert.match(cart(), /aria-label="Remove Gas mask"/);
    assert.match(cart(), /href="\/checkout"/);
});

test("only a known promo code lowers the total", () => {
    assert.equal(applyPromo("NOPE"), false);
    assert.equal(getCart().total, "102.00");
    assert.equal(applyPromo(" steam10 "), true);
    assert.equal(getCart().total, "92.00");
    assert.match(cart(), /STEAM10 applied/);
});

test("a quantity stays a whole number within the stock", () => {
    for (const quantity of [0, -1, 1.5, 4, Number.NaN]) {
        assert.equal(updateQuantity(5, quantity), false);
    }
    assert.equal(updateQuantity(5, 3), true);
    assert.equal(getCart().subtotal, "120.00");
});

test("a total above the balance blocks the payment", () => {
    updateQuantity(1, 3);

    assert.match(cart(), /Insufficient balance: 66 CPR missing/);
    assert.doesNotMatch(cart(), /href="\/checkout"/);
});

test("an emptied cart shows a message and the discount never goes below zero", () => {
    removeFromCart(1);
    removeFromCart(5);
    updateQuantity(3, 1);
    assert.equal(getCart().total, "0.00");

    removeFromCart(3);
    assert.equal(cartLines.length, 0);
    assert.match(cart(), /Your cart is gathering dust/);
});
