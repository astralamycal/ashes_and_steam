import assert from "node:assert/strict";
import { test } from "node:test";
import { itemsForRole, type Role } from "../src/views/components/sidebarItems.ts";

const paths = (role: Role) => itemsForRole(role).map((item) => item.to);

test("a guest only sees public links", () => {
    assert.deepEqual(paths("Guest"), ["/", "/survivors", "/air-quality", "/contact"]);
});

test("restricted links follow the role", () => {
    assert.ok(paths("User").includes("/rotation-calendar"));
    assert.ok(!paths("User").includes("/shadow-telegraph"));
    assert.ok(paths("Editor").includes("/shadow-telegraph"));
    assert.ok(paths("Editor").includes("/editor"));
    assert.ok(!paths("Editor").includes("/admin"));
    assert.ok(paths("Admin").includes("/admin"));
    assert.ok(!paths("Admin").includes("/editor"));
});
