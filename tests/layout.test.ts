import assert from "node:assert/strict";
import { test } from "node:test";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Header from "../src/views/components/layout/Header.tsx";
import Sidebar from "../src/views/components/layout/Sidebar.tsx";
import type { Role } from "../src/views/components/layout/sidebarItems.ts";

function render(component: ComponentType<{ role: Role }>, role: Role) {
    const router = createMemoryRouter([
        { path: "/", handle: { title: "Comptoir" }, element: createElement(component, { role }) },
    ]);
    return renderToStaticMarkup(createElement(RouterProvider, { router }));
}

test("the header shows the route title as given, in French", () => {
    assert.match(render(Header, "Guest"), /Comptoir/);
});

test("the header only offers the login link to a guest", () => {
    const guest = render(Header, "Guest");

    assert.match(guest, /Connexion/);
    assert.doesNotMatch(guest, /Se déconnecter/);
    assert.match(guest, /href="\/login"/);
    assert.doesNotMatch(guest, /href="\/(cart|profile|admin)"/);
    assert.doesNotMatch(guest, /128 Cu/);
});

test("the header gives a user the cart and profile", () => {
    const user = render(Header, "User");

    assert.match(user, /href="\/cart"/);
    assert.match(user, /Panier/);
    assert.match(user, /aria-label="Panier, 0 article"/);
    assert.match(user, /href="\/profile"/);
    assert.doesNotMatch(user, /href="\/admin"/);
});

test("the header gives an editor the cart and profile", () => {
    const editor = render(Header, "Editor");

    assert.match(editor, /Mon profil/);
    assert.match(editor, /aria-label="Se déconnecter"/);
    assert.match(editor, /href="\/cart"/);
    assert.match(editor, /aria-label="Panier, 0 article"/);
    assert.doesNotMatch(editor, /href="\/admin"/);
});

test("the header gives an admin the profile and the cart, without home or settings", () => {
    const admin = render(Header, "Admin");

    assert.match(admin, /Mon profil/);
    assert.doesNotMatch(admin, /aria-label="Accueil"|aria-label="Salle des machines"/);
    assert.match(admin, /href="\/cart"/);
});

test("the engine room only appears for editors and admins", () => {
    assert.doesNotMatch(render(Sidebar, "Guest"), /Salle des machines/);
    assert.doesNotMatch(render(Sidebar, "User"), /Salle des machines/);
    assert.match(render(Sidebar, "Editor"), /Salle des machines/);
    assert.match(render(Sidebar, "Admin"), /Salle des machines/);
});

test("the header shows how many items the cart holds", () => {
    const router = createMemoryRouter([
        { path: "/", element: createElement(Header, { role: "User", cartCount: 3 }) },
    ]);
    const html = renderToStaticMarkup(createElement(RouterProvider, { router }));

    assert.match(html, /aria-label="Panier, 3 articles"/);
    assert.match(html, /aria-hidden="true">3</);
});
