import assert from "node:assert/strict";
import { test } from "node:test";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Header from "../src/views/components/Header.tsx";
import Sidebar from "../src/views/components/Sidebar.tsx";
import type { Role } from "../src/views/components/sidebarItems.ts";

function render(component: ComponentType<{ role: Role }>, role: Role) {
    const router = createMemoryRouter([
        { path: "/", handle: { title: "Comptoir" }, element: createElement(component, { role }) },
    ]);
    return renderToStaticMarkup(createElement(RouterProvider, { router }));
}

test("the header shows the title given by the route", () => {
    assert.match(render(Header, "Guest"), /Comptoir/);
});

test("the header only offers the login link to a guest", () => {
    const guest = render(Header, "Guest");

    assert.match(guest, /Connexion/);
    assert.match(guest, /href="\/login"/);
    assert.doesNotMatch(guest, /href="\/(cart|profile|admin)"/);
});

test("the header gives a user the cart and the profile, without a role label", () => {
    const user = render(Header, "User");

    assert.match(user, /href="\/cart"/);
    assert.match(user, /href="\/profile"/);
    assert.doesNotMatch(user, /href="\/admin"/);
    assert.doesNotMatch(user, /Administrateur|Éditeur/);
});

test("the header gives an editor the cart and an editor label", () => {
    const editor = render(Header, "Editor");

    assert.match(editor, /Éditeur/);
    assert.match(editor, /href="\/cart"/);
    assert.doesNotMatch(editor, /href="\/admin"/);
});

test("the header gives an admin the settings but not the cart", () => {
    const admin = render(Header, "Admin");

    assert.match(admin, /Administrateur/);
    assert.match(admin, /Paramètres/);
    assert.match(admin, /href="\/admin"/);
    assert.doesNotMatch(admin, /href="\/cart"/);
});

test("the engine room only appears for editors and admins", () => {
    assert.doesNotMatch(render(Sidebar, "Guest"), /Salle des machines/);
    assert.doesNotMatch(render(Sidebar, "User"), /Salle des machines/);
    assert.match(render(Sidebar, "Editor"), /Salle des machines/);
    assert.match(render(Sidebar, "Admin"), /Salle des machines/);
});
