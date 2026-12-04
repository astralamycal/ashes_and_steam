import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/sidebarItems.ts";
import {
    addToCart,
    cartLines,
    priceHistory,
    products,
    toggleLike,
} from "../src/views/mocks/shop.ts";
import { lineTotal } from "../src/views/money.ts";
import ProductPage from "../src/views/pages/ProductPage.tsx";
import StorefrontPage from "../src/views/pages/StorefrontPage.tsx";

const shop = (role: Role, url = "/") =>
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
                    createElement(Route, { index: true, element: createElement(StorefrontPage) }),
                ),
            ),
        ),
    );

const titles = (html: string) =>
    [...html.matchAll(/class="card-title"><a [^>]*>([^<]+)</g)].map((match) => match[1]);

test("a guest is invited to log in instead of buying or liking", () => {
    const html = shop("Guest");

    assert.match(html, /href="\/login"/);
    assert.doesNotMatch(html, /aria-label="(Add|Like) /);
});

test("a user can add items in stock only", () => {
    const html = shop("User");

    assert.match(html, /aria-label="Add Gas mask to cart"/);
    assert.match(html, /<button[^>]*aria-label="Add Sulfur filter to cart"[^>]*disabled/);
});

test("the shop sorts by likes by default and follows the address", () => {
    assert.equal(titles(shop("Guest"))[0], "Gas mask");
    assert.equal(titles(shop("Guest", "/?sort=price"))[0], "Canned beans");
    assert.equal(titles(shop("Guest", "/?sort=unknown"))[0], "Gas mask");
    assert.deepEqual(titles(shop("Guest", "/?category=Food")), [
        "Canned beans",
        "Freeze-dried ration",
    ]);
    assert.match(shop("Guest", "/?category=Nothing"), /No items in this category/);
});

test("the cart never exceeds the stock", () => {
    // Pastilles d'iode : 3 en stock, 2 déjà au panier.
    assert.equal(addToCart(5), true);
    assert.equal(addToCart(5), false);
    assert.equal(addToCart(8), false);
    assert.equal(cartLines.find((line) => line.productId === 5)?.quantity, 3);
});

test("a like is counted once and can be removed", () => {
    const before = products[0].like;

    toggleLike(1);
    assert.equal(products[0].like, before + 1);
    toggleLike(1);
    assert.equal(products[0].like, before);
});

const item = (role: Role, id: number) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [`/products/${id}`] },
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: role }) },
                    createElement(Route, {
                        path: "products/:id",
                        element: createElement(ProductPage),
                    }),
                ),
            ),
        ),
    );

test("a card links to its product page", () => {
    assert.match(shop("Guest"), /href="\/products\/1"/);
});

test("the product page offers the cart to users only", () => {
    assert.match(item("User", 1), /type="number"/);
    assert.match(item("Guest", 1), /Log in to add this item/);
    assert.doesNotMatch(item("Guest", 1), /type="number"/);
    assert.match(item("User", 8), /Sold out\./);
    assert.doesNotMatch(item("User", 8), /type="number"/);
});

test("an unknown product shows the error page", () => {
    assert.doesNotMatch(item("User", 999), /class="product"/);
    assert.match(item("User", 999), /Page not found/);
});

test("the price history ends on the current price", () => {
    const history = priceHistory(products[0]);

    assert.equal(history.length, 7);
    assert.equal(history.at(-1)?.price, products[0].unit_price);
});

test("a line total is exact to the cent", () => {
    assert.equal(lineTotal("0.10", 3), "0.30");
    assert.equal(lineTotal("42.00", 2), "84.00");
});
