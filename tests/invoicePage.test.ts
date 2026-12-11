import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import InvoicePage, { Invoice } from "../src/views/pages/shop/InvoicePage.tsx";
import { PurchaseList } from "../src/views/pages/account/PurchasesPage.tsx";
import type { Purchase } from "../src/views/api/shopTypes.ts";

const order: Purchase = {
    id: 12,
    totalPrice: "86.00",
    discountAmount: "10.00",
    status: "PAID",
    date: "2026-12-02T09:42:00.000Z",
    products: [
        { productId: 2, name: "Filtering flask", quantity: 2, unitPrice: "31.00" },
        { productId: 4, name: "Dynamo lamp", quantity: 1, unitPrice: "34.00" },
    ],
};

const invoice = (customer?: { username?: string; email?: string }) =>
    renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(Invoice, { order, customer })),
    );

test("each purchase links to its invoice", () => {
    const html = renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(PurchaseList, { purchases: [order] })),
    );

    assert.match(html, /href="\/orders\/12\/invoice"/);
});

test("an invoice lists the prices paid and its number", () => {
    const html = invoice();

    assert.match(html, /F-2026-0012/);
    assert.match(html, /Filtering flask[\s\S]*31 Cu[\s\S]*62 Cu/);
});

test("the invoice shows the subtotal, the discount and the total", () => {
    const html = invoice();

    assert.match(html, /Sous-total<\/dt><dd>96 Cu/);
    assert.match(html, /Remise<\/dt><dd>−10 Cu/);
    assert.match(html, /Total<\/dt><dd>86 Cu/);
});

test("the invoice names the customer once the API sends it", () => {
    assert.doesNotMatch(invoice(), /Facturé à/);
    assert.match(invoice({ username: "robin", email: "robin@example.test" }), /robin · robin@/);
});

test("a guest cannot read an invoice", () => {
    const html = renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: ["/orders/12/invoice"] },
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: "Guest" }) },
                    createElement(Route, {
                        path: "orders/:id/invoice",
                        element: createElement(InvoicePage),
                    }),
                ),
            ),
        ),
    );

    assert.equal(html, "");
});
