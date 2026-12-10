import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { TwoFactorGenerator } from "../src/services/auth/TwoFactorGenerator.ts";
import {
    TwoFactorService,
    TwoFactorCodeUnavailableError,
} from "../src/services/auth/TwoFactorService.ts";

const secret = "two-factor-service-test-secret";
const codeValue = "123456";
const codeHash = createHmac("sha256", secret).update(codeValue).digest("hex");

function createService(
    updateCount: { value: number },
    findCount: { value: number } = { value: 0 },
    options: { enabledUpdates?: boolean[]; expiration?: Date } = {},
) {
    const code = {
        id: 7,
        codeHash,
        expiration: options.expiration ?? new Date(Date.now() + 60_000),
        usedAt: null,
    };
    const db = {
        twoFactorAuth: {
            findFirst: async () => {
                findCount.value += 1;
                return code;
            },
            updateMany: async (args: { data: { enabled: boolean } }) => {
                updateCount.value += 1;
                options.enabledUpdates?.push(args.data.enabled);
                return { count: 1 };
            },
        },
    };
    const generator = new TwoFactorGenerator();

    return new TwoFactorService(db as never, generator);
}

test("verification accepts and consumes a matching code", async () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    process.env.TWO_FACTOR_HMAC_SECRET = secret;
    const updateCount = { value: 0 };
    const enabledUpdates: boolean[] = [];

    try {
        const valid = await createService(updateCount, undefined, {
            enabledUpdates,
        }).verifyTwoFactorCode("user@example.com", codeValue);
        assert.equal(valid, true);
        assert.equal(updateCount.value, 1);
        assert.deepEqual(enabledUpdates, [true]);
    } finally {
        if (previousSecret === undefined) {
            delete process.env.TWO_FACTOR_HMAC_SECRET;
        } else {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});

test("verification rejects an incorrect code without consuming it", async () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    process.env.TWO_FACTOR_HMAC_SECRET = secret;
    const updateCount = { value: 0 };

    try {
        const valid = await createService(updateCount).verifyTwoFactorCode(
            "user@example.com",
            "654321",
        );
        assert.equal(valid, false);
        assert.equal(updateCount.value, 0);
    } finally {
        if (previousSecret === undefined) {
            delete process.env.TWO_FACTOR_HMAC_SECRET;
        } else {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});

test("verification rejects an expired code without consuming it", async () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    process.env.TWO_FACTOR_HMAC_SECRET = secret;
    const updateCount = { value: 0 };

    try {
        const valid = await createService(updateCount, undefined, {
            expiration: new Date(Date.now() - 1),
        }).verifyTwoFactorCode("expired-code@example.com", codeValue);

        assert.equal(valid, false);
        assert.equal(updateCount.value, 0);
    } finally {
        if (previousSecret === undefined) {
            delete process.env.TWO_FACTOR_HMAC_SECRET;
        } else {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});

test("verification stops querying the database after five failed attempts", async () => {
    const previousSecret = process.env.TWO_FACTOR_HMAC_SECRET;
    process.env.TWO_FACTOR_HMAC_SECRET = secret;
    const updateCount = { value: 0 };
    const findCount = { value: 0 };
    const service = createService(updateCount, findCount);
    const email = "limited-attempts@example.com";

    try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
            assert.equal(await service.verifyTwoFactorCode(email, "654321"), false);
        }

        assert.equal(findCount.value, 5);
        assert.equal(await service.verifyTwoFactorCode(email, codeValue), false);
        assert.equal(findCount.value, 5);
        assert.equal(updateCount.value, 0);
        assert.equal(service.isVerificationLocked(email), true);
    } finally {
        if (previousSecret === undefined) {
            delete process.env.TWO_FACTOR_HMAC_SECRET;
        } else {
            process.env.TWO_FACTOR_HMAC_SECRET = previousSecret;
        }
    }
});

test("expired code lookup throws the typed unavailable error", async () => {
    const updateCount = { value: 0 };
    const service = createService(updateCount, undefined, {
        expiration: new Date(Date.now() - 1),
    });

    await assert.rejects(
        service.getTwoFactorCodeForUser("expired-code@example.com"),
        TwoFactorCodeUnavailableError,
    );
});
