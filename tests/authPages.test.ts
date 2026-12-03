import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import LoginPage from "../src/views/pages/LoginPage.tsx";
import RegisterPage from "../src/views/pages/RegisterPage.tsx";
import TwoFactorPage from "../src/views/pages/TwoFactorPage.tsx";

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

test("the login page asks for an e-mail and a password, and links to register", () => {
    const html = render(LoginPage);

    assert.equal((html.match(/<input[^>]*required=""/g) ?? []).length, 2);
    assert.match(html, /type="email"/);
    assert.match(html, /autoComplete="current-password"/i);
    assert.match(html, /href="\/register"/);
});

test("the 2FA page has one required code field and a resend button that does not submit", () => {
    const html = render(TwoFactorPage);

    assert.equal((html.match(/<input[^>]*required=""/g) ?? []).length, 1);
    assert.match(html, /autoComplete="one-time-code"/i);
    assert.match(html, /<button type="button"[^>]*>Resend e-mail/);
    assert.match(html, /<button type="submit"[^>]*>Enter/);
});
