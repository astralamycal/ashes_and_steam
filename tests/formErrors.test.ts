import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiClientError } from "../src/views/api/api.ts";
import { authFailure, fieldErrors, validate } from "../src/views/utils/formErrors.ts";
import { registerSchema } from "../src/shared/schemas/auth.schema.ts";

test("a 400 with details shows each message under its field, the first one winning", () => {
    const errors = fieldErrors(
        [
            { field: "email", message: "Invalid email" },
            { field: "email", message: "Other" },
            { field: "password", message: "Too small" },
        ],
        { password: "8 caractères minimum." },
    );
    assert.deepEqual(errors, { email: "Invalid email", password: "8 caractères minimum." });
});

test("validation uses the server schema before sending", () => {
    const labels = { password: "8 caractères minimum.", email: "Adresse e-mail invalide." };
    assert.deepEqual(
        validate(
            registerSchema,
            { username: "robin", email: "robin@example.fr", password: "x" },
            labels,
        ),
        { password: "8 caractères minimum." },
    );
    assert.deepEqual(
        validate(
            registerSchema,
            { username: "robin", email: "robin@example.fr", password: "12345678" },
            labels,
        ),
        {},
    );
});

test("taken e-mail and username attach to their field, other errors to the form", () => {
    assert.ok(authFailure(new ApiClientError(409, "EMAIL_TAKEN", "x")).fields?.email);
    assert.ok(authFailure(new ApiClientError(409, "USERNAME_TAKEN", "x")).fields?.username);
    assert.match(
        authFailure(new ApiClientError(401, "INVALID_CREDENTIALS", "x")).form ?? "",
        /incorrect/,
    );
    assert.match(authFailure(new ApiClientError(429, "X", "x")).form ?? "", /Trop de demandes/);
    assert.match(authFailure(new ApiClientError(500, "X", "x")).form ?? "", /erreur/);
});

test("a field error is announced on its field through aria-describedby", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: Field } = await import("../src/views/components/ui/Field.tsx");
    const html = renderToStaticMarkup(
        createElement(Field, {
            label: "E-mail",
            name: "email",
            error: "Cet e-mail est déjà enregistré.",
        }),
    );
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /aria-describedby="[^"]+-error"/);
    assert.match(html, /Cet e-mail est déjà enregistré\./);
});
