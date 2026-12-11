import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { categories, products } from "./fixtures/shop.ts";
import { ApiClientError } from "../src/views/api/api.ts";
import { cartErrorMessage, purchaseErrorMessage } from "../src/views/api/cartApi.ts";
import { likeErrorMessage } from "../src/views/api/likes.ts";
import { discountOf, formatCopper, lineTotal } from "../src/views/utils/money.ts";
import { lastWeek, priceTrend, type PricePoint } from "../src/views/utils/priceHistory.ts";
import type { Product } from "../src/views/api/shopTypes.ts";
import { ProductDetail } from "../src/views/pages/shop/ProductPage.tsx";
import PageNav, { pageItems } from "../src/views/components/ui/PageNav.tsx";
import SortMenu from "../src/views/components/ui/SortMenu.tsx";
import { Storefront } from "../src/views/pages/shop/StorefrontPage.tsx";

const shop = (
    connected: boolean,
    url = "/",
    list: typeof products = products,
    likedIds: number[] = [],
) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [url] },
            createElement(Storefront, {
                products: list as unknown as Product[],
                categories,
                connected,
                likedIds,
            }),
        ),
    );

const titles = (html: string) =>
    [...html.matchAll(/class="card-title"><a [^>]*>([^<]+)</g)].map((match) => match[1]);

test("a guest is invited to log in instead of buying or liking", () => {
    const html = shop(false);

    assert.match(html, /href="\/login"/);
    assert.doesNotMatch(html, /aria-label="(Ajouter|J'aime) /);
});

test("a user can like and add the items in stock only", () => {
    const html = shop(true);

    assert.doesNotMatch(html, /href="\/login"/);
    assert.match(html, /aria-label="J&#x27;aime Gas mask, 128 j&#x27;aime"/);
    assert.match(html, /aria-label="Ajouter Gas mask au panier"/);
    assert.match(
        html,
        /<button[^>]*aria-label="Ajouter Sulfur filter au panier"[^>]*disabled[^>]*>Épuisé</,
    );
});

test("the like button shows which items the account already liked", () => {
    const html = shop(true, "/", products, [1]);

    assert.match(html, /aria-pressed="true"[^>]*aria-label="J&#x27;aime Gas mask/);
    assert.match(html, /aria-pressed="false"[^>]*aria-label="J&#x27;aime Filtering flask/);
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

    assert.doesNotMatch(
        shop(false, "/", [withoutTrend] as unknown as typeof products),
        /class="trend/,
    );
    assert.match(
        shop(false, "/", [{ ...withoutTrend, trend: -1.5 }] as unknown as typeof products),
        /trend-down[^]*−1,5 %/,
    );
});

const item = (connected: boolean, id: number, history?: PricePoint[], liked = false) =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(ProductDetail, {
                product: products.find((product) => product.id === id)! as unknown as Product,
                history,
                connected,
                liked,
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
    assert.match(item(true, 8), /Article épuisé\./);
    assert.match(item(true, 8), /class="product-badge product-badge-out">Rupture</);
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
    assert.match(item(false, 1, history), /preserveAspectRatio="none"/);
});

test("a line total is exact to the cent", () => {
    assert.equal(lineTotal("0.10", 3), "0.30");
    assert.equal(lineTotal("42.00", 2), "84.00");
});

test("a price keeps two decimals, except round amounts", () => {
    assert.equal(formatCopper("12.5"), "12,5 Cu");
    assert.equal(formatCopper("24"), "24 Cu");
    assert.equal(formatCopper("42.00"), "42 Cu");
});

test("the product page has a like button for users only", () => {
    assert.match(item(true, 1), /aria-pressed="false".*<\/svg> J&#x27;aime/);
    // Sur la ligne quantité / panier, comme sur la maquette.
    assert.match(
        item(true, 1),
        /class="purchase-form"[^]*Ajouter au panier[^]*J&#x27;aime[^]*<\/form>/,
    );
    assert.match(item(true, 1, undefined, true), /aria-pressed="true".*<\/svg> J&#x27;aime/);
    assert.doesNotMatch(item(false, 1), /aria-pressed/);
});

test("server errors become French messages", () => {
    const stock = new ApiClientError(409, "INSUFFICIENT_STOCK", "Not enough stock");
    const guest = new ApiClientError(401, "UNAUTHENTICATED", "Authentication is required");

    assert.match(cartErrorMessage(stock), /Stock insuffisant/);
    assert.match(cartErrorMessage(guest), /Connectez-vous/);
    assert.match(cartErrorMessage(new Error("boom")), /Impossible d'ajouter/);
    assert.match(likeErrorMessage(guest), /Connectez-vous/);
    assert.match(likeErrorMessage(stock), /Impossible de modifier/);
});

test("a promo discount is fixed and capped at the subtotal", () => {
    assert.equal(discountOf("102.00", { discount: "10.00" }), "10.00");
    assert.equal(discountOf("5.00", { discount: "10.00" }), "5.00");
    assert.equal(discountOf("102.00"), "0.00");
});

test("purchase errors are explained from their code", () => {
    const error = (status: number, code: string) => new ApiClientError(status, code, "english");

    assert.match(purchaseErrorMessage(error(409, "INSUFFICIENT_FUNDS"), "x"), /Solde insuffisant/);
    assert.match(purchaseErrorMessage(error(400, "INVALID_PROMO_CODE"), "x"), /invalide ou expiré/);
    assert.match(purchaseErrorMessage(error(401, "UNAUTHENTICATED"), "x"), /Connectez-vous/);
    assert.equal(purchaseErrorMessage(error(500, "INTERNAL_SERVER_ERROR"), "repli"), "repli");
    assert.equal(purchaseErrorMessage(new Error("boom"), "repli"), "repli");
});

test("the page numbers keep the first, the last and three around the current page", () => {
    assert.deepEqual(pageItems(1, 7), [1, 2, 3, "gap", 7]);
    assert.deepEqual(pageItems(4, 10), [1, 2, 3, 4, 5, "gap", 10]);
    assert.deepEqual(pageItems(10, 10), [1, "gap", 8, 9, 10]);
    assert.deepEqual(pageItems(2, 3), [1, 2, 3]);
});

test("the pagination names the current page and hides itself for a single page", () => {
    const nav = (page: number, pages: number) =>
        renderToStaticMarkup(createElement(PageNav, { page, pages, onChange: () => {} }));

    assert.match(nav(2, 7), /Page 2 sur 7/);
    assert.match(nav(2, 7), /aria-current="page"[^>]*>2</);
    assert.match(nav(1, 7), /<button[^>]*aria-label="Page précédente"[^>]*disabled/);
    assert.equal(nav(1, 1), "");
});

test("a catalogue of more than one page shows the first eight articles only", () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
        ...products[0],
        id: index + 1,
        name: `Article ${index + 1}`,
    }));
    const html = shop(true, "/", many);

    assert.equal(titles(html).length, 8);
    assert.match(html, /Page 1 sur 2/);
    assert.match(shop(true, "/?page=2", many), /Page 2 sur 2/);
    assert.equal(titles(shop(true, "/?page=2", many)).length, 2);
    assert.match(shop(true, "/?page=99", many), /Page 2 sur 2/);
});

test("the sort menu is a labelled combobox over a listbox", () => {
    const html = renderToStaticMarkup(
        createElement(SortMenu, {
            label: "Trier",
            options: [
                { value: "likes", label: "Les plus aimés" },
                { value: "price", label: "Prix croissant" },
            ],
            value: "price",
            onChange: () => {},
        }),
    );

    assert.match(html, /role="combobox"[^>]*aria-expanded="false"/);
    assert.match(html, /role="listbox"[^>]*hidden/);
    assert.match(html, /role="option"[^>]*aria-selected="true"[^>]*>Prix croissant</);
    assert.match(html, /Trier :<\/span> <span[^>]*>Prix croissant</);
});

test("the product page shows one thumbnail of its only image", () => {
    assert.match(
        item(true, 1),
        /<ul class="product-thumbs" aria-hidden="true"><li><img src="[^"]+" alt=""/,
    );
});
