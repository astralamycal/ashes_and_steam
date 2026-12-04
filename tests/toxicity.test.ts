import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import RedAlertBanner from "../src/views/components/RedAlertBanner.tsx";
import AirQualityPage from "../src/views/pages/AirQualityPage.tsx";

const page = (level: number) => renderToStaticMarkup(createElement(AirQualityPage, { level }));
const banner = (level: number) => renderToStaticMarkup(createElement(RedAlertBanner, { level }));

test("at the threshold the air is still normal", () => {
    assert.match(page(80), /Status: Normal/);
    assert.doesNotMatch(page(80), /Instructions/);
    assert.equal(banner(80), "");
});

test("above the threshold the red alert shows", () => {
    assert.match(page(81), /Status: Red Alert[\s\S]*Sulfur level: 81%[\s\S]*Instructions/);
    assert.match(banner(81), /role="alert"[^>]*>RED ALERT/);
});
