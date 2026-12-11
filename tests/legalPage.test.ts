import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Footer from "../src/views/components/layout/Footer.tsx";
import LegalPage from "../src/views/pages/LegalPage.tsx";

const render = (component: () => ReturnType<typeof LegalPage>) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component)));

test("the legal page has one h1 then h2 sections", () => {
    const html = render(LegalPage);

    assert.equal(html.match(/<h1>/g)?.length, 1);
    assert.match(html, /<h1>Mentions légales<\/h1>/);
    assert.match(html, /<h2 id="legal-host">Hébergeur<\/h2>/);
    assert.match(html, /href="\/contact"/);
    assert.match(html, /Hébergement local/);
});

test("the footer links to the legal page", () => {
    assert.match(render(Footer), /href="\/legal"/);
});
