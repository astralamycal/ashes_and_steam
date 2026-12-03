import assert from "node:assert/strict";
import { test } from "node:test";
import { sidebarSections } from "../src/views/components/sidebarItems.ts";

const items = sidebarSections.flatMap((section) => section.items);

test("the storefront section links to the home page and local category filters", () => {
    assert.deepEqual(
        sidebarSections[0].items.map((item) => item.to),
        [
            "/",
            "/?category=nourriture",
            "/?category=medecine",
            "/?category=soins",
            "/?category=outils",
        ],
    );
});

test("the sidebar exposes all requested application routes", () => {
    const destinations = new Set(items.map((item) => item.to));

    for (const path of [
        "/votes",
        "/shadow-telegraph",
        "/rotation-calendar",
        "/air-quality",
        "/contact",
        "/profile",
        "/profile/edit",
        "/cart",
        "/profile/purchases",
        "/survivors",
        "/login",
        "/register",
        "/verify",
        "/admin",
        "/editor",
    ]) {
        assert.ok(destinations.has(path), `Missing sidebar destination: ${path}`);
    }
});
