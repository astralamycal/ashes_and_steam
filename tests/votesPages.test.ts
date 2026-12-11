import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { ApiClientError } from "../src/views/api/api.ts";
import type { DecreeDto } from "../src/shared/dto/index.ts";
import { DecreeList } from "../src/views/pages/colony/VotesPage.tsx";
import { VoteView, voteErrorMessage } from "../src/views/pages/colony/VotePage.tsx";

const future = new Date(Date.now() + 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();

const decree = (props: Partial<DecreeDto> = {}): DecreeDto => ({
    id: 1,
    title: "Planter 20 arbres",
    description: "De l'ombre.",
    expiration: future,
    open: true,
    creator: { id: 1, username: "admin" },
    creatorId: 1,
    ...props,
});

const render = (element: ReturnType<typeof createElement>) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, element));

const view = (props: Partial<ComponentProps<typeof VoteView>> = {}) =>
    render(
        createElement(VoteView, {
            decree: decree(),
            summary: { decreeId: 1, yes: 3, no: 1, total: 4 },
            connected: true,
            myVote: null,
            onVote: () => {},
            ...props,
        }),
    );

test("the list links to each decree and labels it", () => {
    const html = render(
        createElement(DecreeList, {
            title: "Ouverts",
            items: [decree(), decree({ id: 2 }), decree({ id: 3, open: false })],
            votedIds: [2],
        }),
    );

    assert.match(html, /href="\/votes\/1"[^>]*>Voter</);
    assert.match(html, /href="\/votes\/2"[^>]*>Déjà voté</);
    assert.match(html, /href="\/votes\/3"[^>]*>Résultats</);
});

test("an empty group gets a message", () => {
    assert.match(render(createElement(DecreeList, { title: "Clos", items: [] })), /Aucun vote ici/);
});

test("a user who has not voted gets an enabled ballot", () => {
    const html = view();

    assert.match(html, /type="radio"/);
    assert.doesNotMatch(html, /disabled/);
});

test("a user who has voted sees a disabled ballot and a status", () => {
    const html = view({ myVote: true });

    assert.match(html, /Vous avez voté pour\./);
    assert.match(html, /<fieldset disabled/);
    assert.match(html, /<button[^>]*disabled/);
});

test("a guest reads the results and is invited to log in", () => {
    const html = view({ connected: false });

    assert.doesNotMatch(html, /type="radio"/);
    assert.match(html, /href="\/login"[^>]*>Se connecter pour voter/);
    assert.match(html, /Pour · 3 voix · 75 %/);
});

test("a closed or expired decree shows its results without a ballot", () => {
    for (const closed of [decree({ open: false }), decree({ expiration: past })]) {
        const html = view({ decree: closed });

        assert.doesNotMatch(html, /type="radio"/);
        assert.match(html, /Vote clos/);
        assert.match(html, /Contre · 1 voix · 25 %[\s\S]*Proposition adoptée/);
    }
});

test("server errors get a French message", () => {
    const error = (code: string) => new ApiClientError(409, code, "x");

    assert.match(voteErrorMessage(error("ALREADY_VOTED")), /déjà voté/);
    assert.match(voteErrorMessage(error("DECREE_CLOSED")), /clos/);
    assert.match(
        voteErrorMessage(new ApiClientError(401, "UNAUTHENTICATED", "x")),
        /Connectez-vous/,
    );
});
