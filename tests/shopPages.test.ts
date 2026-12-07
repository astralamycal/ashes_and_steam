import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/sidebarItems.ts";
import {
    addToCart,
    cartLines,
    categories,
    priceHistory,
    products,
    toggleLike,
} from "../src/views/mocks/shop.ts";
import { formatCopper, lineTotal } from "../src/views/money.ts";
import type { Product } from "../src/views/shopTypes.ts";
import ProductPage from "../src/views/pages/ProductPage.tsx";
import { Storefront } from "../src/views/pages/StorefrontPage.tsx";

const shop = (connected: boolean, url = "/", list: Product[] = products) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [url] },
            createElement(Storefront, { products: list, categories, connected }),
        ),
    );

const titles = (html: string) =>
    [...html.matchAll(/class="card-title"><a [^>]*>([^<]+)</g)].map((match) => match[1]);

test("a guest is invited to log in instead of buying or liking", () => {
    const html = shop(false);

    assert.match(html, /href="\/login"/);
    assert.doesNotMatch(html, /aria-label="(Ajouter|J'aime) /);
});

test("a connected user sees the like count of each item", () => {
    assert.match(shop(true), /♥ 128 j&#x27;aime/);
    assert.doesNotMatch(shop(true), /href="\/login"/);
});

test("the shop sorts by likes by default and follows the address", () => {
    assert.equal(titles(shop(false))[0], "Gas mask");
    assert.equal(titles(shop(false, "/?sort=price"))[0], "Canned beans");
    assert.equal(titles(shop(false, "/?sort=unknown"))[0], "Gas mask");
    assert.deepEqual(titles(shop(false, "/?category=Food")), [
        "Canned beans",
        "Freeze-dried ration",
    ]);
});

test("an empty list explains why", () => {
    assert.match(shop(false, "/?category=Nothing"), /Aucun article dans cette catégorie/);
    assert.match(shop(false, "/", []), /Aucun article en vente pour le moment/);
});

test("the trend arrow only shows when the API sends it", () => {
    const { trend: _trend, ...withoutTrend } = products[0];

    assert.doesNotMatch(shop(false, "/", [withoutTrend]), /class="trend/);
    assert.match(shop(false, "/", [{ ...withoutTrend, trend: -1.5 }]), /trend-down[^]*−1,5 %/);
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
    assert.match(shop(false), /href="\/products\/1"/);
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

test("a price keeps two decimals, except round amounts", () => {
    assert.equal(formatCopper("12.5"), "12.50 CPR");
    assert.equal(formatCopper("24"), "24 CPR");
    assert.equal(formatCopper("42.00"), "42 CPR");
});
