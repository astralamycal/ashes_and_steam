import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma, type User } from "../generated/prisma/client.ts";
import { verifyPassword } from "../src/utils/SecurityConfig.ts";
import {
    UserService,
    type CreateUserInput,
    type UpdateUserInput,
} from "../src/services/UserService.ts";

function createFakePrisma() {
    const users: User[] = [];
    let nextId = 1;

    function findUser(where: Prisma.UserWhereUniqueInput): User | undefined {
        if (where.id !== undefined) {
            return users.find((user) => user.id === where.id);
        }
        if (where.username !== undefined) {
            return users.find((user) => user.username === where.username);
        }
        if (where.email !== undefined) {
            return users.find((user) => user.email === where.email);
        }
    }

    return {
        user: {
            create: async ({ data }: { data: CreateUserInput }): Promise<User> => {
                const user: User = {
                    id: nextId++,
                    role: data.role ?? "User",
                    username: data.username,
                    email: data.email,
                    password: data.password,
                    wallet:
                        data.wallet === undefined
                            ? new Prisma.Decimal(10)
                            : data.wallet === null
                              ? null
                              : new Prisma.Decimal(data.wallet),
                    promo_code_id: data.promo_code_id ?? null,
                };
                users.push(user);
                return { ...user };
            },
            findUnique: async ({
                where,
            }: {
                where: Prisma.UserWhereUniqueInput;
            }): Promise<User | null> => {
                const user = findUser(where);
                return user ? { ...user } : null;
            },
            update: async ({
                where,
                data,
            }: {
                where: Prisma.UserWhereUniqueInput;
                data: UpdateUserInput;
            }): Promise<User> => {
                const user = findUser(where);
                if (!user) {
                    throw new Error("User not found");
                }

                if (typeof data.wallet === "number" || typeof data.wallet === "string") {
                    user.wallet = new Prisma.Decimal(data.wallet);
                } else if (data.wallet === null) {
                    user.wallet = null;
                }
                if (typeof data.username === "string") user.username = data.username;
                if (typeof data.email === "string") user.email = data.email;
                if (typeof data.password === "string") user.password = data.password;
                return { ...user };
            },
            delete: async ({ where }: { where: Prisma.UserWhereUniqueInput }): Promise<User> => {
                const user = findUser(where);
                if (!user) {
                    throw new Error("User not found");
                }
                users.splice(users.indexOf(user), 1);
                return { ...user };
            },
        },
    };
}

test("user CRUD operations persist through the fake Prisma client", async () => {
    const fakePrisma = createFakePrisma();
    const userService = new UserService(fakePrisma);
    const userData: CreateUserInput = {
        role: "User",
        username: "robin",
        email: "robin@example.test",
        password: "hashed-password",
        wallet: 0,
    };

    const created = await userService.createUser(userData);
    assert.equal(created.id, 1);
    assert.equal(created.username, userData.username);
    assert.equal(await verifyPassword(userData.password, created.password), true);

    const secondUser = await userService.createUser({
        ...userData,
        username: "alice",
        email: "alice@example.test",
    });
    assert.notEqual(secondUser.id, created.id);

    assert.deepEqual(await userService.findUserById(created.id), created);
    assert.deepEqual(await userService.findUserByUsername("robin"), created);

    const updated = await userService.updateUser(created.id, { wallet: 25 });
    assert.equal(updated.wallet?.toNumber(), 25);

    const passwordUpdated = await userService.updateUser(created.id, { password: "new-password" });
    assert.equal(await verifyPassword("new-password", passwordUpdated.password), true);

    assert.deepEqual(await userService.deleteUser(created.id), passwordUpdated);
    assert.equal(await userService.findUserById(created.id), null);
    assert.deepEqual(await userService.findUserById(secondUser.id), secondUser);
});

test("user lookups return null when no record matches", async () => {
    const fakePrisma = createFakePrisma();
    const userService = new UserService(fakePrisma);

    assert.equal(await userService.findUserById(42), null);
    assert.equal(await userService.findUserByUsername("missing"), null);
});

test("updateUser rejects when the user does not exist", async () => {
    const fakePrisma = createFakePrisma();
    const userService = new UserService(fakePrisma);

    await assert.rejects(userService.updateUser(42, { wallet: 25 }), {
        message: "User not found",
    });
});

test("deleteUser rejects when the user does not exist", async () => {
    const fakePrisma = createFakePrisma();
    const userService = new UserService(fakePrisma);

    await assert.rejects(userService.deleteUser(42), {
        message: "User not found",
    });
});
