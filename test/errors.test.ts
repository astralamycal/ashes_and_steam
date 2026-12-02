import assert from "node:assert/strict";
import express from "express";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { apiErrorHandler } from "../src/middlewares/errors.ts";

let server: Server;
let baseUrl: string;

before(async () => {
    const app = express();
    app.get("/api/test-error", (_req, _res, next) => {
        next(new Error("internal details must not be exposed"));
    });
    app.use("/api", apiErrorHandler);

    server = app.listen(0);
    await new Promise<void>((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });

    const address = server.address();
    if (!address || typeof address === "string") {
        throw new Error("The test server did not start on a TCP port");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
    });
});

test("unexpected API errors return a generic JSON 500", async () => {
    const response = await fetch(`${baseUrl}/api/test-error`);
    const body = await response.json();

    assert.equal(response.status, 500);
    assert.deepEqual(body, {
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred",
        },
    });
});
