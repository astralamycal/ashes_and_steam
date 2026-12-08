import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import EditProfilePage from "../src/views/pages/EditProfilePage.tsx";
import ProfilePage from "../src/views/pages/ProfilePage.tsx";
import PurchasesPage, { PurchaseList } from "../src/views/pages/PurchasesPage.tsx";

const render = (element: ReactElement) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, element));

test("the profile shows the balance and links to its two sub-pages", () => {
    const html = render(createElement(ProfilePage));

    assert.match(html, /128 CPR/);
    assert.match(html, /href="\/profile\/edit"/);
    assert.match(html, /href="\/profile\/purchases"/);
});

test("each order adds up its item quantities", () => {
    const html = render(createElement(PurchasesPage));

    assert.match(html, /Commande n° 0012/);
    assert.match(html, /3 articles/);
    assert.match(html, /1 article /);
});

test("an account without purchases gets an empty message", () => {
    const html = render(createElement(PurchaseList, { purchases: [] }));

    assert.match(html, /Aucun achat pour le moment/);
    assert.doesNotMatch(html, /<ul/);
});

test("account deletion asks for a 2FA code before confirming", () => {
    const html = render(createElement(EditProfilePage));

    assert.match(html, /<dialog[\s\S]*name="code"[\s\S]*<\/dialog>/);
    assert.match(html, /<button type="button"[^>]*>Supprimer mon compte/);
});
