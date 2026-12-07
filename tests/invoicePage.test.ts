import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import type { Role } from "../src/views/components/sidebarItems.ts";
import { orders } from "../src/views/mocks/profile.ts";
import { applyPromo, checkout } from "../src/views/mocks/shop.ts";
import InvoicePage from "../src/views/pages/InvoicePage.tsx";
import PurchasesPage from "../src/views/pages/PurchasesPage.tsx";

const invoice = (id: number, role: Role = "User") =>
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            { initialEntries: [`/orders/${id}/invoice`] },
            createElement(
                Routes,
                null,
                createElement(
                    Route,
                    { element: createElement(Outlet, { context: role }) },
                    createElement(Route, {
                        path: "orders/:id/invoice",
                        element: createElement(InvoicePage),
                    }),
                ),
            ),
        ),
    );

test("each purchase links to its invoice", () => {
    const html = renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(PurchasesPage)),
    );

    assert.match(html, /href="\/orders\/12\/invoice"/);
});

test("an invoice lists the prices paid and its number", () => {
    const html = invoice(12);

    assert.match(html, /F-2026-0012/);
    assert.match(html, /Filtering flask[\s\S]*31 CPR[\s\S]*62 CPR/);
    assert.match(html, /Total<\/dt><dd>96 CPR/);
});

test("the discount of a new order appears on its invoice", () => {
    applyPromo("STEAM10");
    const html = invoice(checkout()!.id);

    assert.match(html, /Subtotal<\/dt><dd>102 CPR/);
    assert.match(html, /Discount<\/dt><dd>−10 CPR/);
    assert.match(html, /Total<\/dt><dd>92 CPR/);
});

test("no invoice for a guest, an unknown order or an unpaid one", () => {
    assert.doesNotMatch(invoice(12, "Guest"), /Filtering flask/);
    assert.match(invoice(999), /Cette galerie s’est effondrée/);

    orders.find((order) => order.id === 9)!.status = "FAILED";
    assert.match(invoice(9), /Cette galerie s’est effondrée/);
});
