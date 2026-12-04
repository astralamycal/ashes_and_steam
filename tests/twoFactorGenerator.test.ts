import assert from "node:assert/strict";
import { test } from "node:test";
import { TwoFactorGenerator } from "../src/services/auth/TwoFactorGenerator.ts";

test("2FA codes are hashed with HMAC-SHA256", () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    process.env.TWO_FACTOR_HMAC_SECRET = "test-secret";

    try {
        assert.equal(
            new TwoFactorGenerator().hashCode("123456"),
            "66390255070e83b7c8a6ef04304e527e289538931b78520d0be9a2a439e918a3",
        );
    } finally {
        if (previousSecret === undefined) {
            delete process.env.TWO_FACTOR_HMAC_SECRET;
        } else {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});

test("2FA code hashing requires a configured HMAC secret", () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    delete process.env.TWO_FACTOR_HMAC_SECRET;

    try {
        assert.throws(
            () => new TwoFactorGenerator().hashCode("123456"),
            /TWO_FACTOR_HMAC_SECRET is not set/,
        );
    } finally {
        if (previousSecret !== undefined) {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});
