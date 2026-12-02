import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { z } from "zod";
import { loginSchema, registerSchema } from "../src/models/auth.schema.ts";
import { contactSchema } from "../src/models/contact.schema.ts";
import { createDecreeSchema } from "../src/models/decree.schema.ts";
import { shiftNoteSchema } from "../src/models/entry.schema.ts";
import { createProductSchema, updateProductSchema } from "../src/models/product.schema.ts";
import { castVoteSchema } from "../src/models/vote.schema.ts";

function issuePaths(schema: z.ZodType, input: unknown): string[] {
    const result = schema.safeParse(input);
    assert.equal(result.success, false, "expected the input to be rejected");
    return result.error!.issues.map((issue) => issue.path.join("."));
}

describe("auth schemas", () => {
    test("register normalizes the email and trims the username", () => {
        const data = registerSchema.parse({
            username: "  robin ",
            email: "  Robin@Example.TEST ",
            password: "password123",
        });

        assert.equal(data.username, "robin");
        assert.equal(data.email, "robin@example.test");
    });

    test("register rejects short passwords and unknown fields", () => {
        assert.ok(
            issuePaths(registerSchema, {
                username: "robin",
                email: "robin@example.test",
                password: "short",
            }).includes("password"),
        );

        const result = registerSchema.safeParse({
            username: "robin",
            email: "robin@example.test",
            password: "password123",
            role: "Admin",
        });
        assert.equal(result.success, false);
    });

    test("login requires a valid email and a password", () => {
        const paths = issuePaths(loginSchema, { email: "not-an-email", password: "" });

        assert.ok(paths.includes("email"));
        assert.ok(paths.includes("password"));
    });
});

describe("product schemas", () => {
    const validProduct = {
        name: "Lampe à vapeur",
        description: "Une lampe qui fonctionne encore.",
        unit_price: 12.5,
        stock: 3,
        image_url: "https://example.test/lampe.png",
    };

    test("create accepts a valid product", () => {
        assert.deepEqual(createProductSchema.parse(validProduct), validProduct);
    });

    test("create rejects invalid prices, stock and image urls", () => {
        const paths = issuePaths(createProductSchema, {
            ...validProduct,
            unit_price: 1.234,
            stock: -1,
            image_url: "lampe.png",
        });

        assert.ok(paths.includes("unit_price"));
        assert.ok(paths.includes("stock"));
        assert.ok(paths.includes("image_url"));
    });

    test("create rejects server-controlled fields", () => {
        assert.equal(createProductSchema.safeParse({ ...validProduct, like: 99 }).success, false);
    });

    test("update accepts a partial body but not an empty one", () => {
        assert.deepEqual(updateProductSchema.parse({ stock: 0 }), { stock: 0 });
        assert.equal(updateProductSchema.safeParse({}).success, false);
    });
});

describe("decree schema", () => {
    test("accepts an expiration in the future", () => {
        const expiration = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const result = createDecreeSchema.safeParse({
            title: "Couvre-feu",
            description: "Rentrez avant la tombée des cendres.",
            expiration,
        });

        assert.equal(result.success, true);
    });

    test("rejects a past or malformed expiration", () => {
        const decree = { title: "Couvre-feu", description: "Rentrez avant la nuit." };

        assert.ok(
            issuePaths(createDecreeSchema, {
                ...decree,
                expiration: "2000-01-01T00:00:00Z",
            }).includes("expiration"),
        );
        assert.ok(
            issuePaths(createDecreeSchema, { ...decree, expiration: "demain" }).includes(
                "expiration",
            ),
        );
    });
});

describe("vote schema", () => {
    test("only accepts a boolean vote", () => {
        assert.deepEqual(castVoteSchema.parse({ vote: false }), { vote: false });
        assert.equal(castVoteSchema.safeParse({ vote: "yes" }).success, false);
        assert.equal(castVoteSchema.safeParse({ vote: true, userId: 1 }).success, false);
    });
});

describe("shift note schema", () => {
    const validNote = {
        notes: "Rien à signaler sur le quai.",
        date: "2026-12-02",
        period: "MORNING",
        eventId: 1,
    };

    test("accepts a valid shift note", () => {
        assert.deepEqual(shiftNoteSchema.parse(validNote), validNote);
    });

    test("rejects an unknown period and a malformed date", () => {
        const paths = issuePaths(shiftNoteSchema, {
            ...validNote,
            period: "NIGHT",
            date: "02/12/2026",
        });

        assert.ok(paths.includes("period"));
        assert.ok(paths.includes("date"));
    });
});

describe("contact schema", () => {
    test("normalizes the email and rejects a too short message", () => {
        const data = contactSchema.parse({
            name: "Amy",
            email: "AMY@Example.test",
            message: "Bonjour, j'ai une question.",
        });
        assert.equal(data.email, "amy@example.test");

        assert.ok(
            issuePaths(contactSchema, {
                name: "Amy",
                email: "amy@example.test",
                message: "Salut",
            }).includes("message"),
        );
    });
});
