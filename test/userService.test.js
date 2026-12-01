import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createUser,
  deleteUser,
  findUserById,
  findUserByUsername,
  updateUser,
} from "../src/services/UserService.ts";

function createFakePrisma() {
  const users = [];
  let nextId = 1;

  function findUser(where) {
    return users.find((user) =>
      Object.entries(where).every(([key, value]) => user[key] === value),
    );
  }

  return {
    user: {
      create: async ({ data }) => {
        const user = { id: nextId++, ...data };
        users.push(user);
        return { ...user };
      },
      findUnique: async ({ where }) => {
        const user = findUser(where);
        return user ? { ...user } : null;
      },
      update: async ({ where, data }) => {
        const user = findUser(where);
        if (!user) {
          throw new Error("User not found");
        }
        Object.assign(user, data);
        return { ...user };
      },
      delete: async ({ where }) => {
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
  const userData = {
    role: "player",
    username: "robin",
    email: "robin@example.test",
    password: "hashed-password",
    wallet: 0,
  };

  const created = await createUser(userData, fakePrisma);
  assert.deepEqual(created, { id: 1, ...userData });

  const secondUser = await createUser(
    { ...userData, username: "alice", email: "alice@example.test" },
    fakePrisma,
  );
  assert.notEqual(secondUser.id, created.id);

  assert.deepEqual(await findUserById(created.id, fakePrisma), created);
  assert.deepEqual(await findUserByUsername("robin", fakePrisma), created);

  const updated = await updateUser(created.id, { wallet: 25 }, fakePrisma);
  assert.deepEqual(updated, { ...created, wallet: 25 });

  assert.deepEqual(await deleteUser(created.id, fakePrisma), updated);
  assert.equal(await findUserById(created.id, fakePrisma), null);
  assert.deepEqual(await findUserById(secondUser.id, fakePrisma), secondUser);
});

test("user lookups return null when no record matches", async () => {
  const fakePrisma = createFakePrisma();

  assert.equal(await findUserById(42, fakePrisma), null);
  assert.equal(await findUserByUsername("missing", fakePrisma), null);
});

test("updateUser rejects when the user does not exist", async () => {
  const fakePrisma = createFakePrisma();

  await assert.rejects(updateUser(42, { wallet: 25 }, fakePrisma), {
    message: "User not found",
  });
});

test("deleteUser rejects when the user does not exist", async () => {
  const fakePrisma = createFakePrisma();

  await assert.rejects(deleteUser(42, fakePrisma), {
    message: "User not found",
  });
});
