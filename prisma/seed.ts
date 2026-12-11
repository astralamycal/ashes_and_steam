import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { categories, products } from "./seed/data/catalog.ts";
import { decrees, events, copperValues } from "./seed/data/colony.ts";
import { seedAccounts } from "./seed/steps/accounts.ts";
import { seedCatalog } from "./seed/steps/catalog.ts";
import { authorizePromoCode, seedPromoCodes } from "./seed/steps/checkout.ts";
import { seedDecrees, seedEvents } from "./seed/steps/colony.ts";
import { seedCopperValues } from "./seed/steps/economy.ts";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL must be set to run the seed.");
}

function getSeedPassword(): string {
    const seedPassword = process.env.SEED_PASSWORD;
    if (!seedPassword || seedPassword.length < 12) {
        throw new Error("SEED_PASSWORD must be set and contain at least 12 characters.");
    }
    return seedPassword;
}

const seedPassword = getSeedPassword();

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
});

async function seed() {
    const [seedUser, seedEditor, seedAdmin] = await seedAccounts(prisma, seedPassword);
    const promoCode = await seedPromoCodes(prisma);
    await seedCatalog(prisma);
    await seedDecrees(prisma, { user: seedUser.id, editor: seedEditor.id, admin: seedAdmin.id });
    await seedEvents(prisma);
    await seedCopperValues(prisma);
    await authorizePromoCode(prisma, seedEditor.id, promoCode.id);

    console.info(
        `Seeded 3 accounts, ${categories.length} categories, ${products.length} products with price history, 2 promo codes, ${decrees.length} decrees with votes, ${events.length} events, and ${copperValues.length} copper values.`,
    );
}

seed()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
