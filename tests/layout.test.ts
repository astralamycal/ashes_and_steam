import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Header from "../src/views/components/Header.tsx";
import Sidebar from "../src/views/components/Sidebar.tsx";
import type { Role } from "../src/views/components/sidebarItems.ts";

function render(component: typeof Header, role: Role) {
    const router = createMemoryRouter([
        { path: "/", handle: { title: "Shop" }, element: createElement(component, { role }) },
    ]);
    return renderToStaticMarkup(createElement(RouterProvider, { router }));
}

test("the header shows the page title and adapts to the role", () => {
    const guest = render(Header, "Guest");
    assert.match(guest, /Shop/);
    assert.match(guest, /href="\/login"/);
    assert.doesNotMatch(guest, /href="\/(cart|profile)"/);

    assert.match(render(Header, "User"), /href="\/cart"/);

    const admin = render(Header, "Admin");
    assert.match(admin, /href="\/admin"/);
    assert.doesNotMatch(admin, /href="\/cart"/);
});

test("the engine room only appears for editors and admins", () => {
    assert.doesNotMatch(render(Sidebar, "User"), /Engine room/);
    assert.match(render(Sidebar, "Editor"), /Engine room/);
});
