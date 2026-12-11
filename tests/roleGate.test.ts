import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, Outlet } from "react-router";
import { RouterProvider } from "react-router/dom";
import RoleGate from "../src/views/components/layout/RoleGate.tsx";
import type { Role } from "../src/views/components/layout/sidebarItems.ts";

// Rend /admin derrière la garde avec le rôle donné.
function visit(role: Role, roles: Role[]) {
    const router = createMemoryRouter(
        [
            {
                element: createElement(Outlet, { context: role }),
                children: [
                    {
                        path: "/admin",
                        element: createElement(RoleGate, { roles }),
                        children: [{ index: true, element: createElement("p", null, "secret") }],
                    },
                    { path: "/login", element: createElement("p", null, "login") },
                    { path: "/", element: createElement("p", null, "home") },
                ],
            },
        ],
        { initialEntries: ["/admin"] },
    );
    const markup = renderToStaticMarkup(createElement(RouterProvider, { router }));
    return { markup, path: router.state.location.pathname };
}

test("guests, users and editors never get the admin page content", () => {
    // Le rendu serveur n'exécute pas la redirection : on vérifie seulement que rien n'est rendu.
    for (const role of ["Guest", "User", "Editor"] as const) {
        assert.doesNotMatch(visit(role, ["Admin"]).markup, /secret/);
    }
});

test("an allowed role sees the page", () => {
    const { markup, path } = visit("Admin", ["Admin"]);
    assert.equal(path, "/admin");
    assert.match(markup, /secret/);
});
