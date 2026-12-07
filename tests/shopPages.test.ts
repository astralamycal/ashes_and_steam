import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { addToCart, cartLines, categories, products, toggleLike } from "../src/views/mocks/shop.ts";
import { formatCopper, lineTotal } from "../src/views/money.ts";
import { lastWeek, priceTrend, type PricePoint } from "../src/views/priceHistory.ts";
import type { Product } from "../src/views/shopTypes.ts";
import { ProductDetail } from "../src/views/pages/ProductPage.tsx";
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

const item = (connected: boolean, id: number, history?: PricePoint[]) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(ProductDetail, {
                product: products.find((product) => product.id === id)!,
                history,
                connected,
            }),
        ),
    );

test("a card links to its product page", () => {
    assert.match(shop(false), /href="\/products\/1"/);
});

test("the product page offers the cart to users only", () => {
    assert.match(item(true, 1), /type="number"/);
    assert.match(item(false, 1), /Connectez-vous pour ajouter cet article/);
    assert.doesNotMatch(item(false, 1), /type="number"/);
    assert.match(item(true, 8), /<button[^>]*disabled[^>]*>Ajouter au panier/);
    assert.match(item(true, 8), /Rupture de stock\./);
    assert.doesNotMatch(item(true, 8), /type="number"/);
});

// Le 7 décembre à midi (UTC).
const now = Date.parse("2026-12-07T12:00:00.000Z");
const history: PricePoint[] = [
    { id: 1, price: "11.50", createdAt: "2026-10-08T12:00:00.000Z" },
    { id: 2, price: "12.00", createdAt: "2026-11-07T12:00:00.000Z" },
    { id: 3, price: "12.50", createdAt: "2026-12-07T12:00:00.000Z" },
];

test("the chart keeps the last price older than a week", () => {
    assert.deepEqual(
        lastWeek(history, now).map((point) => point.id),
        [2, 3],
    );
    assert.deepEqual(lastWeek([], now), []);
});

test("the trend compares with the last price at least 24 hours old", () => {
    assert.equal(priceTrend(history, "12.50", now), 4.2);
    assert.equal(priceTrend(history, "11.40", now), -5);
    assert.equal(priceTrend([history[2]], "12.50", now), 0);
    assert.equal(priceTrend([{ ...history[0], price: "0.00" }], "5.00", now), 0);
});

test("the product page shows the trend and the chart once the history is loaded", () => {
    assert.doesNotMatch(item(false, 1), /price-chart/);
    assert.match(item(false, 1, history), /price-chart/);
    assert.match(item(false, 1, history), /Cours sur 7 jours/);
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
