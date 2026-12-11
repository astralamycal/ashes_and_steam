import assert from "node:assert/strict";
import { test } from "node:test";
import { fitCards } from "../src/views/utils/cardGrid.ts";

test("a wide, tall area gets two rows of nearly square cards", () => {
    const fit = fitCards({ width: 1180, height: 521, gapX: 16, gapY: 12 });

    assert.ok(fit);
    assert.equal(fit.rows, 2);
    assert.equal(fit.columns, 4);
    assert.ok(fit.cardHeight * fit.rows + 12 * (fit.rows - 1) <= 521);
});

test("a short area gets a single row", () => {
    const fit = fitCards({ width: 784, height: 345, gapX: 16, gapY: 12 });

    assert.ok(fit);
    assert.equal(fit.rows, 1);
});

test("an area too small for a card gets no layout", () => {
    assert.equal(fitCards({ width: 800, height: 150, gapX: 16, gapY: 12 }), undefined);
});

test("a large screen shows at least eight cards when they fit", () => {
    const fit = fitCards({ width: 1296, height: 412, gapX: 16, gapY: 12 });

    assert.ok(fit);
    assert.ok(fit.columns * fit.rows >= 8);
});
