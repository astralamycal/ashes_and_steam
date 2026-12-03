import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { EventType, Roles } from "../generated/prisma/enums.ts";
import { hashPassword } from "../src/utils/SecurityConfig.ts";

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

const products = [
    {
        name: "Copper Water Flask",
        description: "A sturdy flask for long journeys.",
        unit_price: "12.50",
        stock: 40,
    },
    {
        name: "Brass Hand Lantern",
        description: "A reliable oil lantern for the tunnels.",
        unit_price: "24.00",
        stock: 18,
    },
    {
        name: "Boiler Repair Kit",
        description: "Essential tools and seals for boiler repairs.",
        unit_price: "38.75",
        stock: 12,
    },
    {
        name: "Smoked Ration Pack",
        description: "A compact, long-lasting ration pack.",
        unit_price: "8.25",
        stock: 75,
    },
    {
        name: "Wool Filter Mask",
        description: "A washable mask for dusty air shafts.",
        unit_price: "16.00",
        stock: 30,
    },
    {
        name: "Coal Briquette Bundle",
        description: "Compressed fuel for small stoves.",
        unit_price: "19.50",
        stock: 50,
    },
    {
        name: "Insulated Work Gloves",
        description: "Heat-resistant gloves for maintenance crews.",
        unit_price: "21.00",
        stock: 22,
    },
    {
        name: "Signal Flare Set",
        description: "Three bright flares for emergency signaling.",
        unit_price: "14.75",
        stock: 35,
    },
    {
        name: "Water Purification Tin",
        description: "Portable tablets for treating drinking water.",
        unit_price: "6.50",
        stock: 90,
    },
    {
        name: "Steam Gauge",
        description: "A replacement pressure gauge for field equipment.",
        unit_price: "32.00",
        stock: 9,
    },
];

const events = [
    {
        title: "Northern Depot Ravitaillement",
        type: EventType.RAVITAILLEMENT,
        date: new Date("2026-12-08T08:00:00.000Z"),
    },
    {
        title: "Boiler 3 Maintenance",
        type: EventType.MAINTENANCE,
        date: new Date("2026-12-10T09:00:00.000Z"),
    },
    {
        title: "Lower Deck Couvre-feu",
        type: EventType.COUVRE_FEU,
        date: new Date("2026-12-12T20:00:00.000Z"),
    },
    {
        title: "Market Hall Gathering",
        type: EventType.AUTRE,
        date: new Date("2026-12-14T15:00:00.000Z"),
    },
];

const copperValues = [
    { value: "18.40", trend: "0.25", date: new Date("2026-12-01T12:00:00.000Z") },
    { value: "18.65", trend: "0.25", date: new Date("2026-12-02T12:00:00.000Z") },
    { value: "18.50", trend: "-0.15", date: new Date("2026-12-03T12:00:00.000Z") },
];

async function seed() {
    const accounts = [
        { username: "seed_user", email: "user@seed.ashes-and-steam.local", role: Roles.User },
        { username: "seed_editor", email: "editor@seed.ashes-and-steam.local", role: Roles.Editor },
        { username: "seed_admin", email: "admin@seed.ashes-and-steam.local", role: Roles.Admin },
    ];

    const seededUsers = [];
    for (const account of accounts) {
        const password = await hashPassword(seedPassword);
        const user = await prisma.user.upsert({
            where: { email: account.email },
            update: { username: account.username, role: account.role, password },
            create: { ...account, password },
        });
        seededUsers.push(user);
    }

    const promoCode = await prisma.promoCode.upsert({
        where: { code: "STEAM10" },
        update: {
            discount: "10.00",
            expiration: new Date("2027-12-31T23:59:59.000Z"),
            active: true,
        },
        create: {
            code: "STEAM10",
            discount: "10.00",
            expiration: new Date("2027-12-31T23:59:59.000Z"),
        },
    });

    for (const product of products) {
        await prisma.product.upsert({
            where: { name: product.name },
            update: {
                description: product.description,
                unit_price: product.unit_price,
                stock: product.stock,
                image_url: `https://placehold.co/640x480?text=${encodeURIComponent(product.name)}`,
            },
            create: {
                ...product,
                image_url: `https://placehold.co/640x480?text=${encodeURIComponent(product.name)}`,
            },
        });
    }

    const decreeFixtures = [
        {
            title: "Ration the emergency coal reserve",
            description: "Reserve coal for the boiler and medical ward until the next delivery.",
            expiration: new Date("2027-01-15T23:59:59.000Z"),
            open: true,
        },
        {
            title: "Close the east service tunnel",
            description: "The east service tunnel remains closed pending structural repairs.",
            expiration: new Date("2026-11-30T23:59:59.000Z"),
            open: false,
        },
    ];

    for (const decree of decreeFixtures) {
        const existing = await prisma.decree.findFirst({ where: { title: decree.title } });
        if (existing) {
            await prisma.decree.update({
                where: { id: existing.id },
                data: { ...decree, creator_id: seededUsers[2].id },
            });
        } else {
            await prisma.decree.create({
                data: { ...decree, creator_id: seededUsers[2].id },
            });
        }
    }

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

    await prisma.user.update({
        where: { id: seededUsers[1].id },
        data: { authorized_code: { connect: { id: promoCode.id } } },
    });

    console.info(
        "Seeded 3 accounts, 10 products, a promo code, 2 decrees, 4 events, and 3 copper values.",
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
