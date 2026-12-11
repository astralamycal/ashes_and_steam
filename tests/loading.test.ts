import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "../src/views/components/ui/Loading.tsx";

test("the loading gear is decorative and the text is announced as a status", () => {
    const html = renderToStaticMarkup(createElement(Loading, { label: "Chargement du panier…" }));

    assert.match(html, /<p class="loading" role="status">/);
    assert.match(html, /class="loading-gear" aria-hidden="true"><\/span>Chargement du panier…/);
});

test("the loading message keeps a page class next to its own", () => {
    const html = renderToStaticMarkup(createElement(Loading, { className: "air-quality-loading" }));

    assert.match(html, /class="loading air-quality-loading"/);
    assert.match(html, /Chargement…/);
});
