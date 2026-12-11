import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import LoginPage from "../src/views/pages/auth/LoginPage.tsx";
import RegisterPage from "../src/views/pages/auth/RegisterPage.tsx";
import TwoFactorPage from "../src/views/pages/auth/TwoFactorPage.tsx";
import { passwordStrength } from "../src/views/utils/passwordStrength.ts";

const render = (page: () => ReactElement) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, createElement(page)));

const input = (html: string, name: string) =>
    html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";

test("registration asks for an account, an optional promo code and consent", () => {
    const html = render(RegisterPage);

    for (const name of ["username", "email", "password", "consent"]) {
        assert.match(input(html, name), /required=""/);
    }
    assert.ok(input(html, "promoCode"));
    assert.doesNotMatch(input(html, "promoCode"), /required/);
    assert.equal(input(html, "confirmPassword"), "");
    assert.match(html, /Pourquoi s(&#x27;|')inscrire/);
});

test("login hides the password, marks the first step and links to registration", () => {
    const html = render(LoginPage);

    assert.match(input(html, "password"), /type="password"/);
    assert.match(input(html, "remember"), /role="switch"/);
    assert.match(html, /aria-current="step">Identifiants/);
    assert.match(html, /href="\/register"/);
});

test("the 2FA page expects 6 digits and blocks resending at first", () => {
    const html = render(TwoFactorPage);

    assert.match(input(html, "code"), /pattern="\[0-9\]\{6\}"/);
    assert.match(input(html, "code"), /class="field-control auth-code"/);
    assert.match(html, /<button[^>]*disabled=""[^>]*>Renvoyer dans 0:45/);
    assert.match(html, /aria-current="step">Code par e-mail/);
});

test("password strength grows with length and variety", () => {
    assert.deepEqual(passwordStrength("Ab1"), { score: 0, label: "trop court" });
    assert.deepEqual(passwordStrength("abcdefgh"), { score: 1, label: "moyenne" });
    assert.deepEqual(passwordStrength("Abcdefg1"), { score: 3, label: "bonne" });
    assert.deepEqual(passwordStrength("Abcdefghijk1"), { score: 4, label: "forte" });
});
