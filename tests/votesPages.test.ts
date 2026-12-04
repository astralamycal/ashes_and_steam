import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import VotePage from "../src/views/pages/VotePage.tsx";
import VotesPage, { DecreeList } from "../src/views/pages/VotesPage.tsx";

const render = (element: ReactElement, url = "/") =>
    renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] }, element));

const detail = (id: number) =>
    render(
        createElement(
            Routes,
            null,
            createElement(Route, { path: "votes/:id", element: createElement(VotePage) }),
        ),
        `/votes/${id}`,
    );

test("the list links to every decree", () => {
    const html = render(createElement(VotesPage));

    for (const id of [1, 2, 3, 4]) assert.match(html, new RegExp(`href="/votes/${id}"`));
});

test("an empty group gets a message", () => {
    const html = render(createElement(DecreeList, { title: "Open", items: [] }));

    assert.match(html, /No votes here/);
});

test("only an open decree without a vote shows the ballot", () => {
    assert.match(detail(1), /type="radio"/);
    assert.match(detail(2), /You voted for\./);
    for (const id of [2, 3, 4]) assert.doesNotMatch(detail(id), /type="radio"/);
});

test("a closed decree shows its results", () => {
    assert.match(detail(3), /74%[\s\S]*26%[\s\S]*Proposal adopted/);
    assert.match(detail(4), /40%[\s\S]*60%[\s\S]*Proposal rejected/);
});
