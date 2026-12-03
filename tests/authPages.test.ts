import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import RegisterPage from "../src/views/pages/RegisterPage.tsx";

const render = (page: () => ReactElement) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, createElement(page)));

test("every register field is labelled and required", () => {
    const html = render(RegisterPage);
    const inputs = html.match(/<input[^>]*>/g) ?? [];

    assert.equal(inputs.length, 5);
    for (const input of inputs) assert.match(input, /required=""/);
    const ids = [...html.matchAll(/<input[^>]*\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(ids.length, 4);
    for (const id of ids) assert.ok(html.includes(`for="${id}"`));
    assert.match(html, /<label class="auth-consent"><input type="checkbox"/);
    assert.match(html, /href="\/login"/);
});
