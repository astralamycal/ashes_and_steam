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
    assert.deepEqual(sections, ["Comptoir", "Colonie", "Salle des machines"]);
    assert.deepEqual(
        sidebarSections[0].items.map((item) => item.to),
        ["/"],
    );

    const markup = renderSidebar("Guest");
    assert.equal([...markup.matchAll(/aria-current="page"/g)].length, 1);
});

test("a guest sees only public sidebar links", () => {
    const markup = renderSidebar("Guest");
    const destinations = new Set(renderedLinks(markup));

    assert.deepEqual(destinations, new Set(["/", "/survivors", "/air-quality", "/contact"]));
    assert.match(markup, /Journal/);
    assert.doesNotMatch(markup, /Autres pages|Salle des machines/);
});

test("the sidebar links follow the user's role", () => {
    const user = new Set(renderedLinks(renderSidebar("User")));
    assert.ok(user.has("/votes"));
    assert.ok(user.has("/rotation-calendar"));
    assert.ok(!user.has("/shadow-telegraph"));
    assert.ok(!user.has("/login"));
    assert.ok(!user.has("/register"));
    assert.ok(!user.has("/verify"));

    const editor = new Set(renderedLinks(renderSidebar("Editor")));
    assert.ok(editor.has("/shadow-telegraph"));
    assert.ok(editor.has("/editor"));
    assert.ok(!editor.has("/admin"));

    const admin = new Set(renderedLinks(renderSidebar("Admin")));
    assert.ok(admin.has("/shadow-telegraph"));
    assert.ok(admin.has("/admin"));
    assert.ok(!admin.has("/editor"));
});

test("journal and telegraph point to their distinct routes", () => {
    assert.ok(
        items.some((item) => item.label === "Journal" && item.to === "/survivors" && !item.roles),
    );
    assert.ok(
        items.some(
            (item) =>
                item.label === "Télégraphe" &&
                item.to === "/shadow-telegraph" &&
                item.roles?.includes("Editor") &&
                item.roles.includes("Admin"),
        ),
    );
});
