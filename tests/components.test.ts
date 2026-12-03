import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Field from "../src/views/components/Field.tsx";
import Message, { MessageConfirmation } from "../src/views/components/Message.tsx";

test("a field links its label and its error to the control", () => {
    const html = renderToStaticMarkup(
        createElement(Field, { id: "email", label: "E-mail", error: "Invalid address" }),
    );

    assert.match(html, /<label[^>]*for="email"/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /aria-describedby="email-error"/);
    assert.match(html, /id="email-error"[^>]*>Invalid address/);
});

test("a multiline field renders a textarea without error attributes", () => {
    const html = renderToStaticMarkup(createElement(Field, { multiline: true, label: "Message" }));

    assert.match(html, /<textarea/);
    assert.doesNotMatch(html, /aria-invalid|multiline/);
});

test("only error messages interrupt screen readers", () => {
    const render = (variant: "error" | "empty") =>
        renderToStaticMarkup(createElement(Message, { variant, children: "Text" }));

    assert.match(render("error"), /role="alert"/);
    assert.match(render("empty"), /role="status"/);
});

test("message confirmation is shown only after a successful send", () => {
    const render = (sent: boolean) =>
        renderToStaticMarkup(
            createElement(
                MemoryRouter,
                null,
                createElement(MessageConfirmation, {
                    sent,
                    email: "survivor@example.test",
                    onClose: () => undefined,
                }),
            ),
        );

    assert.equal(render(false), "");
    assert.match(render(true), /role="dialog"/);
    assert.match(render(true), /Une copie a été envoyée à survivor@example\.test\./);
});
