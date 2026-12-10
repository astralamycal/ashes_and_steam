import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import ContactPage from "../src/views/pages/ContactPage.tsx";

test("the contact page renders a centered contact form without an illustration", () => {
    const html = renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(ContactPage)),
    );

    assert.match(html, /class="contact-page"/);
    assert.doesNotMatch(html, /<h1>Nous écrire<\/h1>/);
    assert.match(html, /class="contact-layout"/);
    assert.match(html, /class="contact-fields"/);
    assert.match(html, /name="name"/);
    assert.match(html, /name="email"/);
    assert.match(html, /name="message"/);
    assert.doesNotMatch(html, /contact-placeholder|contact-illustration|contact-caption/);
    assert.doesNotMatch(html, /Une question ou une idée pour la colonie/);
    assert.match(html, /Vos données servent uniquement à vous répondre/);
});
