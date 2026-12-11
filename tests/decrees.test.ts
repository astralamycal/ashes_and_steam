import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { VoteService } from "../src/services/colony/VoteService.ts";

interface TestDecree {
    id: number;
    open: boolean;
    expiration: Date;
}

interface StoredVote {
    decree_id: number;
    user_id: number;
    vote: boolean;
}

interface VoteLookup {
    where: { decree_id_user_id: { decree_id: number; user_id: number } };
}

const decreeId = 1;
const userId = 42;
const oneHour = 60 * 60 * 1000;

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError("database error", {
        code,
        clientVersion: "test",
    });
}

function decree(overrides: Partial<TestDecree> = {}): TestDecree {
    return {
        id: decreeId,
        open: true,
        expiration: new Date(Date.now() + oneHour),
        ...overrides,
    };
}

function createVoteDatabase(decrees: TestDecree[], options: { raceOnCreate?: boolean } = {}) {
    const decreesById = new Map(decrees.map((item) => [item.id, item]));
    const votes: StoredVote[] = [];

    return {
        decree: {
            findUnique: async ({ where }: { where: { id: number } }) =>
                decreesById.get(where.id) ?? null,
        },
        vote: {
            count: async ({ where }: { where: { decree_id: number; vote: boolean } }) =>
                votes.filter(
                    (item) => item.decree_id === where.decree_id && item.vote === where.vote,
                ).length,
            findUnique: async ({ where }: VoteLookup) => {
                const key = where.decree_id_user_id;
                const existing = votes.find(
                    (item) => item.decree_id === key.decree_id && item.user_id === key.user_id,
                );
                return existing ? { id: 1 } : null;
            },
            create: async ({ data }: { data: StoredVote }) => {
                if (options.raceOnCreate) {
                    throw knownError("P2002");
                }
                votes.push(data);
                return { id: votes.length };
            },
        },
        storedVotes: () => votes,
    };
}

test("castVote records the vote and returns the updated tally", async () => {
    const database = createVoteDatabase([decree()]);

    const summary = await new VoteService(database).castVote(decreeId, userId, { vote: true });

    assert.deepEqual(summary, { decreeId, yes: 1, no: 0, total: 1 });
    assert.deepEqual(database.storedVotes(), [
        { decree_id: decreeId, user_id: userId, vote: true },
    ]);
});

test("votes from different accounts are counted as yes and no", async () => {
    const service = new VoteService(createVoteDatabase([decree()]));

    await service.castVote(decreeId, userId, { vote: true });
    await service.castVote(decreeId, 43, { vote: false });
    const summary = await service.castVote(decreeId, 44, { vote: true });

    assert.deepEqual(summary, { decreeId, yes: 2, no: 1, total: 3 });
    assert.deepEqual(await service.getVotes(decreeId), summary);
});

test("the same account cannot vote twice and the tally stays unchanged", async () => {
    const database = createVoteDatabase([decree()]);
    const service = new VoteService(database);
    await service.castVote(decreeId, userId, { vote: true });

    await assert.rejects(service.castVote(decreeId, userId, { vote: false }), {
        status: 409,
        code: "ALREADY_VOTED",
    });

    assert.equal(database.storedVotes().length, 1);
    assert.deepEqual(await service.getVotes(decreeId), { decreeId, yes: 1, no: 0, total: 1 });
});

test("castVote answers ALREADY_VOTED when a concurrent vote wins the race", async () => {
    const database = createVoteDatabase([decree()], { raceOnCreate: true });

    await assert.rejects(new VoteService(database).castVote(decreeId, userId, { vote: true }), {
        status: 409,
        code: "ALREADY_VOTED",
    });

    assert.equal(database.storedVotes().length, 0);
});

test("a vote on a closed or expired decree is refused and stores nothing", async () => {
    const closedDecrees = [
        decree({ open: false }),
        decree({ expiration: new Date(Date.now() - oneHour) }),
    ];

    for (const closedDecree of closedDecrees) {
        const database = createVoteDatabase([closedDecree]);

        await assert.rejects(new VoteService(database).castVote(decreeId, userId, { vote: true }), {
            status: 409,
            code: "DECREE_CLOSED",
        });

        assert.equal(database.storedVotes().length, 0);
    }
});

test("voting on or counting an unknown decree answers DECREE_NOT_FOUND", async () => {
    const service = new VoteService(createVoteDatabase([decree()]));

    await assert.rejects(service.castVote(999, userId, { vote: true }), {
        status: 404,
        code: "DECREE_NOT_FOUND",
    });
    await assert.rejects(service.getVotes(999), { code: "DECREE_NOT_FOUND" });
});
