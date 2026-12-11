import type { PrismaClient } from "../../../generated/prisma/client.ts";
import { copperValues } from "../data/colony.ts";

export async function seedCopperValues(prisma: PrismaClient) {
    for (const copperValue of copperValues) {
        const existing = await prisma.copperValue.findFirst({
            where: { date: copperValue.date },
        });
        if (existing) {
            await prisma.copperValue.update({
                where: { id: existing.id },
                data: copperValue,
            });
        } else {
            await prisma.copperValue.create({ data: copperValue });
        }
    }
}
