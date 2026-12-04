import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiServiceError } from "../src/services/ApiServiceError.ts";
import { ProductService } from "../src/services/ProductService.ts";

test("an editor cannot update product fields other than price or stock", async () => {
    let databaseCalled = false;
    const rejectIfCalled = async () => {
        databaseCalled = true;
        throw new Error("Database should not be called");
    };
    const service = new ProductService({
        category: { findUnique: rejectIfCalled },
        product: {
            findMany: rejectIfCalled,
            findUnique: rejectIfCalled,
            create: rejectIfCalled,
            update: rejectIfCalled,
            delete: rejectIfCalled,
        },
        productPrice: { create: rejectIfCalled },
        $transaction: rejectIfCalled,
    });

    await assert.rejects(
        service.updateProduct(1, { name: "Updated name" }, "Editor"),
        (error: unknown) =>
            error instanceof ApiServiceError &&
            error.status === 403 &&
            error.code === "PRODUCT_UPDATE_FORBIDDEN",
    );
    assert.equal(databaseCalled, false);
});
