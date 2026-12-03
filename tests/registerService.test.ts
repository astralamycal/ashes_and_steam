import assert from "node:assert/strict";
import { test } from "node:test";
import { Register } from "../src/services/auth/RegisterService.ts";
import type { Prisma, User } from "../generated/prisma/client.ts";

test("registration maps the API promoCodeId to Prisma promo_code_id", async () => {
    let createdData: Prisma.UserUncheckedCreateInput | undefined;
    const database = {
        user: {
            create: async ({ data }: { data: Prisma.UserUncheckedCreateInput }): Promise<User> => {
                createdData = data;
                return {
                    id: 1,
                    username: data.username,
                    email: data.email,
                    password: data.password,
                    role: data.role ?? "User",
                    wallet: null,
                    promo_code_id: data.promo_code_id ?? null,
                };
            },
        },
    };
    const register = new Register(database);

    await register.saveUsertoDB({
        username: "robin",
        email: "robin@example.test",
        password: "correct-horse-battery",
        promoCodeId: 7,
    });

    assert.equal(createdData?.promo_code_id, 7);
    assert.equal("promoCodeId" in (createdData ?? {}), false);
});
