import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { MemoryRouter } from "react-router";
import { renderToStaticMarkup } from "react-dom/server";
import TelegraphBanner from "../src/views/components/layout/TelegraphBanner.tsx";
import { AirQualityView, elapsed } from "../src/views/pages/colony/AirQualityPage.tsx";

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
    renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(TelegraphBanner, { airStatus: status(level, alert) }),
        ),
    );

test("without red alert the air is normal and the banner stays calm", () => {
    assert.match(page(38, false), /État : Normal/);
    assert.doesNotMatch(page(38, false), /Consignes/);
    assert.doesNotMatch(banner(38, false), /role="alert"/);
    assert.match(banner(38, false), /TÉLÉGRAPHE — Air : 38 % de soufre/);
});

test("a red alert shows the level, the instructions and the banner", () => {
    assert.match(
        page(86, true),
        /État : Alerte Rouge[\s\S]*Taux de soufre[\s\S]*86 %[\s\S]*Effets sur le marché[\s\S]*Consignes/,
    );
    assert.match(banner(86, true), /role="alert"[^>]*>ALERTE ROUGE/);
});

test("the threshold shown comes from the server", () => {
    assert.match(page(10, false), /Seuil d(&#x27;|')alerte : 80 %/);
});

test("the page waits for the first value", () => {
    assert.match(renderToStaticMarkup(createElement(AirQualityView, {})), /Chargement/);
});

test("without alert the page shows the last measure and the history", () => {
    const html = renderToStaticMarkup(
        createElement(AirQualityView, {
            status: status(38, false),
            history: [37, 38],
            now: Date.parse("2026-12-08T00:00:05.000Z"),
        }),
    );
    assert.match(html, /Dernière mesure[\s\S]*il y a 5 s/);
    assert.match(html, /Dernières mesures[\s\S]*37 %[\s\S]*38 %/);
    assert.doesNotMatch(html, /Effets sur le marché/);
});

test("an unreachable server shows N/A instead of values", () => {
    const html = renderToStaticMarkup(createElement(AirQualityView, { failed: true }));
    assert.match(html, /État : N\/A/);
    assert.match(html, /<p class="toxicity-level">N\/A<\/p>/);
    assert.match(html, /Seuil d(&#x27;|')alerte : N\/A/);
    assert.match(html, /Dernière mesure[\s\S]*N\/A/);
    assert.match(html, /Dernières mesures[\s\S]*N\/A/);
    assert.doesNotMatch(html, /<meter/);
});

test("the elapsed time reads seconds, minutes and hours, or N/A", () => {
    const now = Date.parse("2026-12-08T02:00:00.000Z");
    assert.equal(elapsed("2026-12-08T01:59:30.000Z", now), "il y a 30 s");
    assert.equal(elapsed("2026-12-08T01:57:00.000Z", now), "il y a 3 min");
    assert.equal(elapsed("2026-12-07T23:00:00.000Z", now), "il y a 3 h");
    assert.equal(elapsed("not a date", now), "N/A");
    assert.equal(elapsed(undefined, now), "N/A");
});

test("the banner leads to the air quality page", () => {
    assert.match(banner(38, false), /<a [^>]*href="\/air-quality"/);
});
