import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TelegraphBanner from "../src/views/components/TelegraphBanner.tsx";
import { AirQualityView } from "../src/views/pages/AirQualityPage.tsx";

const status = (level: number, alert: boolean) => ({
    level,
    threshold: 80,
    alert,
    manualAlert: false,
    updatedAt: "2026-12-08T00:00:00.000Z",
});
const page = (level: number, alert: boolean) =>
    renderToStaticMarkup(createElement(AirQualityView, { status: status(level, alert) }));
const banner = (level: number, alert: boolean) =>
    renderToStaticMarkup(createElement(TelegraphBanner, { airStatus: status(level, alert) }));

test("without red alert the air is normal and the banner stays calm", () => {
    assert.match(page(38, false), /État : Normal/);
    assert.doesNotMatch(page(38, false), /Consignes/);
    assert.doesNotMatch(banner(38, false), /role="alert"/);
    assert.match(banner(38, false), /TÉLÉGRAPHE — Air : 38 % de soufre/);
});

test("a red alert shows the level, the instructions and the banner", () => {
    assert.match(page(86, true), /État : Alerte Rouge[\s\S]*Taux de soufre : 86 %[\s\S]*Consignes/);
    assert.match(banner(86, true), /role="alert"[^>]*>ALERTE ROUGE/);
});

test("the threshold shown comes from the server", () => {
    assert.match(page(10, false), /Seuil d(&#x27;|')alerte : 80 %/);
});

test("the page waits for the first value", () => {
    assert.match(renderToStaticMarkup(createElement(AirQualityView, {})), /Chargement/);
});
