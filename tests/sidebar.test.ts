import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Sidebar from "../src/views/components/Sidebar.tsx";
import { sections, sidebarSections, type Role } from "../src/views/components/sidebarItems.ts";

const items = sidebarSections.flatMap((section) => section.items);

function renderSidebar(role: Role) {
    const router = createMemoryRouter([{ path: "/", element: createElement(Sidebar, { role }) }]);
    return renderToStaticMarkup(createElement(RouterProvider, { router }));
}

function renderedLinks(markup: string) {
    return [...markup.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
}

test("the public shop section only exposes the unfiltered storefront", () => {
    assert.deepEqual(sections, ["Trading post", "Colony", "Engine room"]);
    assert.deepEqual(
        sidebarSections[0].items.map((item) => item.to),
        ["/"],
    );

    const markup = renderSidebar("Guest");
    assert.match(markup, /All items/);
    assert.equal([...markup.matchAll(/aria-current="page"/g)].length, 1);
});

test("a guest sees only public sidebar links including the survivor log", () => {
    const markup = renderSidebar("Guest");
    const destinations = new Set(renderedLinks(markup));

    assert.deepEqual(
        destinations,
        new Set(["/", "/votes", "/survivors", "/air-quality", "/contact", "/rotation-calendar"]),
    );
    assert.match(markup, /Journal des survivants/);
    assert.doesNotMatch(markup, /Telegraph|Administration|Engine room/);
    assert.ok(items.some((item) => item.to === "/survivors" && !item.roles));
});

test("the survivor log link is visible to every role", () => {
    for (const role of ["Guest", "User", "Editor", "Admin"] as const) {
        assert.ok(
            renderedLinks(renderSidebar(role)).includes("/survivors"),
            `${role} should see the public survivor log`,
        );
    }
});

test("the sidebar links follow each user's role", () => {
    const user = new Set(renderedLinks(renderSidebar("User")));
    assert.ok(user.has("/votes"));
    assert.ok(user.has("/rotation-calendar"));
    assert.ok(!user.has("/shadow-telegraph"));

    const editor = new Set(renderedLinks(renderSidebar("Editor")));
    assert.ok(editor.has("/shadow-telegraph"));
    assert.ok(editor.has("/editor"));
    assert.ok(!editor.has("/admin"));
    assert.ok(!editor.has("/admin/users"));

    const admin = new Set(renderedLinks(renderSidebar("Admin")));
    assert.ok(admin.has("/shadow-telegraph"));
    assert.ok(admin.has("/admin"));
    assert.ok(admin.has("/admin/users"));
    assert.ok(!admin.has("/admin/logs"));
    assert.ok(!admin.has("/editor"));
});

test("the survivor log and telegraph point to distinct routes", () => {
    assert.ok(
        items.some(
            (item) =>
                item.label === "Journal des survivants" && item.to === "/survivors" && !item.roles,
        ),
    );
    assert.ok(
        items.some(
            (item) =>
                item.label === "Telegraph" &&
                item.to === "/shadow-telegraph" &&
                item.roles?.includes("Editor") &&
                item.roles.includes("Admin"),
        ),
    );
});
