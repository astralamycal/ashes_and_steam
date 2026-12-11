import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ConfirmDelete from "../src/views/components/ui/ConfirmDelete.tsx";
import Field from "../src/views/components/ui/Field.tsx";
import Message from "../src/views/components/ui/Message.tsx";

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

test("a message can receive page-specific styling", () => {
    const html = renderToStaticMarkup(
        createElement(Message, {
            variant: "success",
            className: "message-confirmation",
            children: "Message envoyé",
        }),
    );

    assert.match(html, /class="message message-success message-confirmation"/);
    assert.match(html, /role="status"/);
});

test("a delete confirmation uses the default sentence or a custom message", () => {
    const render = (props: object) =>
        renderToStaticMarkup(
            createElement(ConfirmDelete, { target: "amy", onConfirm() {}, onClose() {}, ...props }),
        );

    assert.match(render({}), /Supprimer « amy » \? Cette action est irréversible\./);
    assert.match(
        render({ message: "Supprimer le compte de amy ? Cette action est définitive." }),
        /Supprimer le compte de amy \? Cette action est définitive\./,
    );
});
