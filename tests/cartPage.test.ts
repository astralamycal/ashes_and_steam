import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/layout/sidebarItems.ts";
import CartPage, { CartView } from "../src/views/pages/shop/CartPage.tsx";
import type { Cart } from "../src/views/api/shopTypes.ts";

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
        {
            productId: 3,
            name: "Canned beans",
            imageUrl: "",
            quantity: 10,
            unitPrice: "6.00",
            subtotal: "60.00",
            stock: 60,
            category: { id: 1, name: "Food" },
        },
    ],
};

const view = (props: Partial<ComponentProps<typeof CartView>> = {}) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(CartView, {
                cart,
                status: "",
                onQuantity: () => {},
                onRemove: () => {},
                onApplyPromo: () => {},
                onClearPromo: () => {},
                ...props,
            }),
        ),
    );

const page = (role: Role) =>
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

test("a guest is redirected to the login page", () => {
    // Navigate ne rend rien : la redirection se fait dans un effet.
    assert.equal(page("Guest"), "");
});

test("the cart lists its lines and totals", () => {
    const html = view();

    assert.match(html, /aria-label="Retirer Gas mask"/);
    assert.match(html, /Food/);
    assert.match(html, /Total<\/dt><dd class="cart-total">102 Cu/);
    assert.match(html, /href="\/checkout"/);
});

test("a promo code is a fixed discount that never goes below zero", () => {
    const promo = { id: 1, code: "STEAM10", discount: "10.00", expiration: "2027-01-01" };

    assert.match(view({ promo }), /STEAM10 appliqué : −10 Cu/);
    assert.match(view({ promo }), /Total<\/dt><dd class="cart-total">92 Cu/);
    assert.match(
        view({ promo: { ...promo, discount: "500.00" } }),
        /Total<\/dt><dd class="cart-total">0 Cu/,
    );
    assert.match(view({ promoError: "Code promo invalide ou expiré." }), /Code promo invalide/);
});

test("the balance only shows once the API sends it", () => {
    assert.doesNotMatch(view(), /Solde actuel/);
    assert.match(view({ wallet: "128.00" }), /Solde après achat<\/dt><dd>26 Cu/);
});

test("a total above the balance blocks the payment", () => {
    const html = view({ wallet: "36.00" });

    assert.match(html, /Solde insuffisant : il manque 66 Cu/);
    assert.doesNotMatch(html, /href="\/checkout"/);
});

test("an emptied cart shows a message", () => {
    const html = view({ cart: { items: [], total: "0.00" } });

    assert.match(html, /Votre panier prend la poussière/);
    assert.match(html, /<a class="button button-secondary" href="\/"[^>]*>Aller au comptoir<\/a>/);
    assert.doesNotMatch(html, /<table/);
});

test("a cart edit error is an alert, a success stays a discreet status", () => {
    const failed = view({ editError: "Stock insuffisant." });

    assert.match(failed, /role="alert"[^>]*>Stock insuffisant\./);
    assert.doesNotMatch(view({ status: "Gas mask retiré de votre panier." }), /role="alert"/);
});
