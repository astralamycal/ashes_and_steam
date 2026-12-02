import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyPassword } from "../src/utils/SecurityConfig.ts";
import { UserService } from "../src/services/UserService.ts";

function createFakePrisma(): {
    user: {
        create: (args: { data: Record<string, any> }) => Promise<Record<string, any>>;
        findUnique: (args: { where: Record<string, any> }) => Promise<Record<string, any> | null>;
        update: (args: {
            where: Record<string, any>;
            data: Record<string, any>;
        }) => Promise<Record<string, any>>;
        delete: (args: { where: Record<string, any> }) => Promise<Record<string, any>>;
    };
} {
    const users: Array<any> = [];
    let nextId = 1;

    function findUser(where: any) {
        return users.find((user) =>
            Object.entries(where).every(([key, value]) => user[key] === value),
        );
    }

    return {
        user: {
            create: async ({ data }: any) => {
                const user = { id: nextId++, ...data };
                users.push(user);
                return { ...user };
            },
            findUnique: async ({ where }: any) => {
                const user = findUser(where);
                return user ? { ...user } : null;
            },
            update: async ({ where, data }: any) => {
                const user = findUser(where);
                if (!user) {
                    throw new Error("User not found");
                }
                Object.assign(user, data);
                return { ...user };
            },
            delete: async ({ where }: any) => {
                const index = users.findIndex((user) =>
                    Object.entries(where).every(([key, value]) => user[key] === value),
                );
                if (index === -1) {
                    throw new Error("User not found");
                }
                return { ...users.splice(index, 1)[0] };
            },
        },
    };
}

test("user CRUD operations persist through the fake Prisma client", async () => {
    const fakePrisma = createFakePrisma();
    const userService = new UserService(fakePrisma);
    const userData = {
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
    assert.deepEqual(updated, { ...created, wallet: 25 });

    assert.deepEqual(await userService.deleteUser(created.id), updated);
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
