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

test("the header translates the current route title to English", () => {
    assert.match(render(Header, "Guest"), /Shop/);
});

test("the header only offers the login link to a guest", () => {
    const guest = render(Header, "Guest");

    assert.match(guest, /Log in/);
    assert.doesNotMatch(guest, /Log out/);
    assert.match(guest, /href="\/login"/);
    assert.doesNotMatch(guest, /href="\/(cart|profile|admin)"/);
    assert.doesNotMatch(guest, /128 Cu/);
});

test("the header gives a user the cart, wallet, and profile", () => {
    const user = render(Header, "User");

    assert.match(user, /href="\/cart"/);
    assert.match(user, /Cart/);
    assert.match(user, /aria-label="Cart, 0 items"/);
    assert.match(user, /128 Cu/);
    assert.match(user, /href="\/profile"/);
    assert.doesNotMatch(user, /href="\/admin"/);
});

test("the header gives an editor the cart, wallet, and profile", () => {
    const editor = render(Header, "Editor");

    assert.match(editor, /128 Cu/);
    assert.match(editor, /My profile/);
    assert.match(editor, /Log out/);
    assert.match(editor, /href="\/cart"/);
    assert.match(editor, /aria-label="Cart, 0 items"/);
    assert.doesNotMatch(editor, /href="\/admin"/);
});

test("the header gives an admin the wallet and profile but not the cart", () => {
    const admin = render(Header, "Admin");

    assert.match(admin, /128 Cu/);
    assert.match(admin, /My profile/);
    assert.doesNotMatch(admin, /href="\/admin"/);
    assert.doesNotMatch(admin, /href="\/cart"/);
});

test("the engine room only appears for editors and admins", () => {
    assert.doesNotMatch(render(Sidebar, "Guest"), /Engine room/);
    assert.doesNotMatch(render(Sidebar, "User"), /Engine room/);
    assert.match(render(Sidebar, "Editor"), /Engine room/);
    assert.match(render(Sidebar, "Admin"), /Engine room/);
});

test("the header shows how many items the cart holds", () => {
    const router = createMemoryRouter([
        { path: "/", element: createElement(Header, { role: "User", cartCount: 3 }) },
    ]);
    const html = renderToStaticMarkup(createElement(RouterProvider, { router }));

    assert.match(html, /aria-label="Cart, 3 items"/);
    assert.match(html, /aria-hidden="true">3</);
});
