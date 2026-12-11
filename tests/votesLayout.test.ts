import assert from "node:assert/strict";
import { test } from "node:test";
import { allocateRows } from "../src/views/pages/colony/VotesPage.tsx";

const sizes = { head: 42, card: 184, gap: 24, pager: 52, empty: 24 };

test("every row is kept when both vote groups fit on the screen", () => {
    assert.deepEqual(allocateRows(1000, [2, 1], sizes, 24), [2, 1]);
});

test("the longest group gives up rows first and each group keeps at least one", () => {
    assert.deepEqual(allocateRows(600, [3, 1], sizes, 24), [1, 1]);
    assert.deepEqual(allocateRows(800, [4, 2], sizes, 24), [2, 1]);
});

test("an empty group only takes the height of its title and message", () => {
    assert.deepEqual(allocateRows(400, [1, 0], sizes, 24), [1, 0]);
});
