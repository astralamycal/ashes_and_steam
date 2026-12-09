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
    SurvivorLogList,
} from "../src/views/pages/SurvivorsPage.tsx";
import SurvivorsPage from "../src/views/pages/SurvivorsPage.tsx";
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
            announcement: "New INFO log: Vote opened",
            hasMore: true,
            isLoadingMore: false,
            onLoadMore: () => undefined,
        }),
    );

    assert.match(html, /<time dateTime="2026-12-07T10:00:00\.000Z">/);
    assert.match(html, /<strong>INFO<\/strong>/);
    assert.match(html, /<strong>WARNING<\/strong>/);
    assert.match(html, /<strong>ERROR<\/strong>/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /New INFO log: Vote opened/);
    assert.match(html, /<button type="button">Charger plus<\/button>/);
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
