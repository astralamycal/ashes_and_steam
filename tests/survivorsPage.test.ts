import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import {
    filterLogs,
    loadLogs,
    mergeLogs,
    parseLog,
} from "../src/views/pages/colony/survivorLogs.ts";
import { SurvivorLogList } from "../src/views/pages/colony/SurvivorLogList.tsx";
import SurvivorsPage from "../src/views/pages/colony/SurvivorsPage.tsx";
import type { PublicLogDto } from "../src/shared/dto/index.ts";

const entries: PublicLogDto[] = [
    { id: 4, type: "INFO", message: "Product purchased", createdAt: "2026-12-07T11:00:00.000Z" },
    { id: 3, type: "ERROR", message: "Power relay failed", createdAt: "2026-12-07T10:00:00.000Z" },
    {
        id: 2,
        type: "WARNING",
        message: "Air pressure event",
        createdAt: "2026-12-07T09:00:00.000Z",
    },
    { id: 1, type: "INFO", message: "Vote opened", createdAt: "2026-12-07T08:00:00.000Z" },
];

function render(element: ReactElement) {
    return renderToStaticMarkup(
        createElement(RouterProvider, {
            router: createMemoryRouter([{ path: "/", element }]),
        }),
    );
}

test("the public survivor log renders levels, timestamps, announcements, and pagination", () => {
    const html = render(
        createElement(SurvivorLogList, {
            logs: entries,
            announcement: "Nouvelle entrée — Information : Vote ouvert",
            hasMore: true,
            isLoadingMore: false,
            onLoadMore: () => undefined,
        }),
    );

    assert.match(html, /<time dateTime="2026-12-07T10:00:00\.000Z">/);
    assert.match(html, /<strong>Information<\/strong>/);
    assert.match(html, /<strong>Avertissement<\/strong>/);
    assert.match(html, /<strong>Erreur<\/strong>/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /Nouvelle entrée — Information : Vote ouvert/);
    assert.match(html, /Article acheté/);
    assert.match(html, /<button type="button">Charger plus<\/button>/);
});

test("log searches match the French display message", () => {
    assert.deepEqual(
        filterLogs(entries, "article acheté", "All").map(({ id }) => id),
        [4],
    );
});

test("known application log messages are rendered in French", () => {
    const html = render(
        createElement(SurvivorLogList, {
            logs: [
                {
                    id: 8,
                    type: "INFO",
                    message: "User account deleted",
                    createdAt: "2026-12-07T14:00:00.000Z",
                },
            ],
            announcement: "",
            hasMore: false,
            isLoadingMore: false,
            onLoadMore: () => undefined,
        }),
    );

    assert.match(html, /Compte utilisateur supprimé/);
    assert.doesNotMatch(html, /User account deleted/);
});

test("the public page does not redirect guests to login", () => {
    const html = render(createElement(SurvivorsPage));

    assert.match(html, /Journal des survivants/);
    assert.match(html, /Chargement\.\.\./);
    assert.doesNotMatch(html, /Log in|\/login/);
});

test("logs are requested from the public paginated endpoint", async () => {
    let requestPath = "";
    mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
        requestPath = String(input);
        return new Response(
            JSON.stringify({
                data: {
                    logs: entries.map((entry) => ({ ...entry, userId: null })),
                    total: 3,
                },
            }),
            {
                status: 200,
                headers: { "Content-Type": "application/json" },
            },
        );
    });

    const result = await loadLogs(50);

    assert.equal(requestPath, "/api/logs?limit=50&offset=50");
    assert.deepEqual(result, { logs: entries, total: 3, count: entries.length });
});

test("search and category filters only show matching loaded logs", () => {
    assert.deepEqual(
        filterLogs(entries, "power", "All").map(({ id }) => id),
        [3],
    );
    assert.deepEqual(
        filterLogs(entries, "", "Events").map(({ id }) => id),
        [2],
    );
    assert.deepEqual(
        filterLogs(entries, "", "Votes").map(({ id }) => id),
        [1],
    );
    assert.deepEqual(
        filterLogs(entries, "", "Market").map(({ id }) => id),
        [4],
    );
});

test("category filters use structured categories with localized log messages", () => {
    const marketLog = parseLog({
        id: 5,
        type: "INFO",
        category: "MARKET",
        message: "Commande terminée",
        createdAt: "2026-12-07T12:00:00.000Z",
    });
    const alertLog = parseLog({
        id: 6,
        type: "WARNING",
        category: "ALERT",
        message: "Pression atmosphérique instable",
        createdAt: "2026-12-07T13:00:00.000Z",
    });
    const survivorLog = parseLog({
        id: 7,
        type: "INFO",
        category: "SURVIVOR",
        message: "Compte créé",
        createdAt: "2026-12-07T14:00:00.000Z",
    });

    assert.ok(marketLog);
    assert.ok(alertLog);
    assert.ok(survivorLog);
    assert.equal(marketLog.category, "MARKET");
    assert.deepEqual(
        filterLogs([marketLog, alertLog, survivorLog], "", "Market").map(({ id }) => id),
        [5],
    );
    assert.deepEqual(
        filterLogs([marketLog, alertLog, survivorLog], "", "Alerts").map(({ id }) => id),
        [6],
    );
    assert.deepEqual(
        filterLogs([marketLog, alertLog, survivorLog], "", "Survivors").map(({ id }) => id),
        [7],
    );
    assert.deepEqual(filterLogs([marketLog, alertLog, survivorLog], "", "Events"), []);
});

test("live logs are added newest first and duplicate IDs are removed", () => {
    const merged = mergeLogs(entries.slice(1), [entries[0], entries[0]]);

    assert.deepEqual(
        merged.map(({ id }) => id),
        [4, 3, 2, 1],
    );
});

test("an empty log displays its empty state and no pagination button", () => {
    const html = render(
        createElement(SurvivorLogList, {
            logs: [],
            announcement: "",
            hasMore: false,
            isLoadingMore: false,
            onLoadMore: () => undefined,
        }),
    );

    assert.match(html, /Aucune entrée de journal trouvée\./);
    assert.doesNotMatch(html, /Charger plus/);
});
