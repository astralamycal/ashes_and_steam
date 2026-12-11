import type { PrismaClient } from "../../../generated/prisma/client.ts";
import { decrees, events } from "../data/colony.ts";

// Les décrets sont créés par l'admin ; l'habitant et l'éditeur votent.
export async function seedDecrees(
    prisma: PrismaClient,
    users: { admin: number; user: number; editor: number },
) {
    for (const decree of decrees) {
        const existing = await prisma.decree.findFirst({ where: { title: decree.title } });
        if (existing) {
            await prisma.decree.update({
                where: { id: existing.id },
                data: { ...decree, creator_id: users.admin },
            });
        } else {
            await prisma.decree.create({
                data: { ...decree, creator_id: users.admin },
            });
        }
    }

    const voteFixtures = [
        { decreeTitle: decrees[0].title, userId: users.user, vote: true },
        { decreeTitle: decrees[0].title, userId: users.editor, vote: false },
        { decreeTitle: decrees[1].title, userId: users.user, vote: true },
    ];
    for (const vote of voteFixtures) {
        const decree = await prisma.decree.findFirstOrThrow({
            where: { title: vote.decreeTitle },
            select: { id: true },
        });
        const existingVote = await prisma.vote.findFirst({
            where: { decree_id: decree.id, user_id: vote.userId },
        });

        if (existingVote) {
            await prisma.vote.update({
                where: { id: existingVote.id },
                data: { vote: vote.vote },
            });
        } else {
            await prisma.vote.create({
                data: { decree_id: decree.id, user_id: vote.userId, vote: vote.vote },
            });
        }
    }
}

export async function seedEvents(prisma: PrismaClient) {
    for (const event of events) {
        const existing = await prisma.event.findFirst({
            where: { title: event.title, date: event.date },
        });
        if (existing) {
            await prisma.event.update({ where: { id: existing.id }, data: event });
        } else {
            await prisma.event.create({ data: event });
        }
    }
}
