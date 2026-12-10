import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { EventType, Roles } from "../generated/prisma/enums.ts";
import { hashPassword } from "../src/utils/password.ts";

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

const categories = [
    { name: "Équipement de terrain" },
    { name: "Provisions" },
    { name: "Fournitures de maintenance" },
    { name: "Signaux et sécurité" },
    { name: "Shitpost" },
];

const products = [
    {
        name: "Nathan",
        category: "Shitpost",
        description: "On l'aime pas",
        unit_price: "1.00",
        base_price: "1.00",
        stock: 2,
        image_url: "/images/products/nathan.jpg",
    },
    {
        name: "Happy Bread",
        category: "Shitpost",
        description: "ça se mange je crois",
        unit_price: "3.00",
        base_price: "3.00",
        stock: 3,
        image_url: "/images/products/happy_bread.png",
    },
    {
        name: "Micré Couteur",
        category: "Shitpost",
        description: "Permet d'écouter avec écoute",
        unit_price: "10.00",
        base_price: "10.00",
        stock: 2,
        image_url: "/images/products/micré_couteur.png",
    },
    {
        name: "Manette de vitesse",
        category: "Shitpost",
        description: "Sponso par f1",
        unit_price: "20.00",
        base_price: "20.00",
        stock: 3,
        image_url: "/images/products/manette_de_vitesse.png",
    },
    {
        name: "Oli",
        category: "Shitpost",
        description: "Bigflo",
        unit_price: "4.00",
        base_price: "4.00",
        stock: 350,
        image_url: "/images/products/oli.png",
    },
    {
        name: "Triple monstre",
        category: "Shitpost",
        description: "Force aux toilettes...",
        unit_price: "6.00",
        base_price: "6.00",
        stock: 72,
        image_url: "/images/products/triple_monstre.png",
    },
    {
        name: "Doritos what's app",
        category: "Shitpost",
        description: "Made by colonel whassap",
        unit_price: "2.00",
        base_price: "2.00",
        stock: 202,
        image_url: "/images/products/doritos_whats_app.png",
    },
    {
        name: "Burgizar",
        category: "Shitpost",
        description: "Dans la france à macron",
        unit_price: "42.00",
        base_price: "42.00",
        stock: 36,
        image_url: "/images/products/burgizar.png",
    },
    {
        name: "Depresso",
        category: "Shitpost",
        description: "Top cinco scariest jumpscares - scary alert",
        unit_price: "1.00",
        base_price: "1.00",
        stock: 65,
        image_url: "/images/products/depresso.png",
    },
    {
        name: "Spheal",
        category: "Shitpost",
        description: "il é for",
        unit_price: "6.00",
        base_price: "6.00",
        stock: 99999,
        image_url: "/images/products/spheal.png",
    },
    {
        name: "Silly car",
        category: "Shitpost",
        description: "Attention il mange des piles",
        unit_price: "99.00",
        base_price: "99.00",
        stock: 32,
        image_url: "/images/products/silly_car.png",
    },
    {
        name: "Gambling addiction",
        category: "Shitpost",
        description: "Casse croute",
        unit_price: "999.00",
        base_price: "999.00",
        stock: 15,
        image_url: "/images/products/gambling_addiction.png",
    },
    {
        name: "Shorty",
        category: "Shitpost",
        description: "Surprise surprise",
        unit_price: "300.00",
        base_price: "300.00",
        stock: 80,
        image_url: "/images/products/shorty.png",
    },
    {
        name: "soup",
        category: "Shitpost",
        description: "soupy soupa",
        unit_price: "67.00",
        base_price: "67.00",
        stock: 50,
        image_url: "/images/products/soup.png",
    },
    {
        name: "watedogdouin",
        category: "Shitpost",
        description: "huh?",
        unit_price: "30.00",
        base_price: "30.00",
        stock: 25,
        image_url: "/images/products/watedogdouin.png",
    },
    {
        name: "Steak haché stylé",
        category: "Shitpost",
        description: "Elle est trop swag",
        unit_price: "45.00",
        base_price: "45.00",
        stock: 404,
        image_url: "/images/products/steak_haché_stylé.png",
    },
    {
        name: "Mac cars",
        category: "Shitpost",
        description: "Delicious snack",
        unit_price: "2.00",
        base_price: "2.00",
        stock: 109,
        image_url: "/images/products/mac_cars.png",
    },
    {
        name: "Despacito",
        category: "Shitpost",
        description: "og roblox",
        unit_price: "15.00",
        base_price: "15.00",
        stock: 1,
        image_url: "/images/products/despacito.png",
    },
    {
        name: "Séance de sport",
        category: "Shitpost",
        description: "Matt boxing",
        unit_price: "9.00",
        base_price: "9.00",
        stock: 8,
        image_url: "/images/products/séance_de_sport.png",
    },
    {
        name: "html/css",
        category: "Shitpost",
        description: "Menu burger css pur",
        unit_price: "1.00",
        base_price: "1.00",
        stock: 42,
        image_url: "/images/products/html_css.png",
    },
    {
        name: "Minecraft",
        category: "Shitpost",
        description: "Minecraft gratuit torrent",
        unit_price: "20.00",
        base_price: "20.00",
        stock: 98,
        image_url: "/images/products/minecraft.png",
    },
    {
        name: "Brique de laid",
        category: "Shitpost",
        description: "Il a une superbe personnalité",
        unit_price: "3.00",
        base_price: "3.00",
        stock: 64,
        image_url: "/images/products/brique_de_laid.png",
    },
    {
        name: "Pain légèrement rassi",
        category: "Shitpost",
        description: "Peut-être encore comestible",
        unit_price: "2.00",
        base_price: "2.00",
        stock: 25,
        image_url: "/images/products/pain_légèrement_rassi.png",
    },
    {
        name: "Gigot de sealion",
        category: "Shitpost",
        description: "Le mets le plus raffiné qu'on puisse trouver",
        unit_price: "25.00",
        base_price: "25.00",
        stock: 16,
        image_url: "/images/products/gigot_de_sealion.png",
    },
    {
        name: "Gobelet de caftière",
        category: "Shitpost",
        description: "Un contenant pour n'importe quel liquide. n'importe !",
        unit_price: "1.00",
        base_price: "1.00",
        stock: 74,
        image_url: "/images/products/gobelet_de_caftière.png",
    },
    {
        name: "Masque à gaz",
        category: "Shitpost",
        description: "À porter après que ton camarade aie pété",
        unit_price: "14.00",
        base_price: "14.00",
        stock: 26,
        image_url: "/images/products/masque_à_gaz.png",
    },
    {
        name: "Orange au chocolat",
        category: "Shitpost",
        description: "Vous aimez ça ?",
        unit_price: "5.00",
        base_price: "5.00",
        stock: 34,
        image_url: "/images/products/orange_au_chocolat.png",
    },
    {
        name: "soup²",
        category: "Shitpost",
        description: "Délicieux et réconfortant",
        unit_price: "7.00",
        base_price: "7.00",
        stock: 32,
        image_url: "/images/products/soup².png",
    },
    {
        name: "Fuser éclérante",
        category: "Shitpost",
        description: "Ça brille",
        unit_price: "31.00",
        base_price: "31.00",
        stock: 16,
        image_url: "/images/products/fuser_éclérante.png",
    },
    {
        name: "Lanterne à main en laiton",
        category: "Équipement de terrain",
        description: "Une lanterne à huile fiable pour les tunnels.",
        unit_price: "24.00",
        base_price: "12.00",
        stock: 18,
    },
    {
        name: "Kit de réparation de chaudière",
        category: "Fournitures de maintenance",
        description: "Outils et joints essentiels pour les réparations de chaudière.",
        unit_price: "38.75",
        base_price: "23.00",
        stock: 12,
    },
    {
        name: "Pack de rations fumées",
        category: "Provisions",
        description: "Un pack de rations compact et de longue conservation.",
        unit_price: "8.25",
        base_price: "4.10",
        stock: 75,
    },
    {
        name: "Masque filtrant en laine",
        category: "Signaux et sécurité",
        description: "Un masque lavable pour les conduits d'air poussiéreux.",
        unit_price: "16.00",
        base_price: "8.00",
        stock: 30,
    },
    {
        name: "Lot de briquettes de charbon",
        category: "Provisions",
        description: "Combustible compressé pour petits poêles.",
        unit_price: "19.50",
        base_price: "9.75",
        stock: 50,
    },
    {
        name: "Gants de travail isolants",
        category: "Équipement de terrain",
        description: "Gants résistants à la chaleur pour les équipes de maintenance.",
        unit_price: "21.00",
        base_price: "10.50",
        stock: 22,
    },
    {
        name: "Lot de fusées de signalisation",
        category: "Signaux et sécurité",
        description: "Trois fusées lumineuses pour la signalisation d'urgence.",
        unit_price: "14.75",
        base_price: "7.25",
        stock: 35,
    },
    {
        name: "Boîte de purification d'eau",
        category: "Provisions",
        description: "Comprimés portatifs pour traiter l'eau potable.",
        unit_price: "6.50",
        base_price: "3.20",
        stock: 90,
    },
    {
        name: "Manomètre à vapeur",
        category: "Fournitures de maintenance",
        description: "Un manomètre de rechange pour l'équipement de terrain.",
        unit_price: "32.00",
        base_price: "17.00",
        stock: 9,
    },
];

const events = [
    {
        title: "Ravitaillement du dépôt nord",
        type: EventType.RAVITAILLEMENT,
        date: new Date("2026-12-08T08:00:00.000Z"),
    },
    {
        title: "Maintenance de la chaudière 3",
        type: EventType.MAINTENANCE,
        date: new Date("2026-12-10T09:00:00.000Z"),
    },
    {
        title: "Couvre-feu du pont inférieur",
        type: EventType.COUVRE_FEU,
        date: new Date("2026-12-12T20:00:00.000Z"),
    },
    {
        title: "Rassemblement de la halle du marché",
        type: EventType.AUTRE,
        date: new Date("2026-12-14T15:00:00.000Z"),
    },
];

const copperValues = Array.from({ length: 30 }, (_, index) => {
    const day = new Date();
    day.setUTCHours(12, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - (29 - index));

    const value = 18.2 + index * 0.035 + Math.sin(index * 0.8) * 0.22;
    const previousValue =
        index === 0 ? value : 18.2 + (index - 1) * 0.035 + Math.sin((index - 1) * 0.8) * 0.22;

    return {
        value: value.toFixed(2),
        trend: (value - previousValue).toFixed(2),
        date: day,
    };
});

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

    const categoryIds = new Map<string, number>();
    for (const category of categories) {
        const savedCategory = await prisma.category.upsert({
            where: { name: category.name },
            update: {},
            create: category,
        });
        categoryIds.set(category.name, savedCategory.id);
    }

    await prisma.promoCode.upsert({
        where: { code: "OLD_STEAM5" },
        update: {
            discount: "5.00",
            expiration: new Date("2020-01-01T00:00:00.000Z"),
            active: false,
        },
        create: {
            code: "OLD_STEAM5",
            discount: "5.00",
            expiration: new Date("2020-01-01T00:00:00.000Z"),
            active: false,
        },
    });

    for (const product of products) {
        const { category, ...productData } = product;
        const categoryId = categoryIds.get(category);
        if (categoryId === undefined) {
            throw new Error(`Unknown seed category: ${category}`);
        }

        await prisma.product.upsert({
            where: { name: product.name },
            update: {
                description: product.description,
                unit_price: product.unit_price,
                base_price: product.base_price,
                stock: product.stock,
                image_url:
                    product.image_url ??
                    `https://placehold.co/640x480?text=${encodeURIComponent(product.name)}`,
                category_id: categoryId,
            },
            create: {
                ...productData,
                category_id: categoryId,
                image_url:
                    product.image_url ??
                    `https://placehold.co/640x480?text=${encodeURIComponent(product.name)}`,
            },
        });

        const savedProduct = await prisma.product.findUniqueOrThrow({
            where: { name: product.name },
            select: { id: true },
        });
        const currentPrice = Number(product.unit_price);
        for (const [historyIndex, daysAgo] of [60, 30, 0].entries()) {
            const createdAt = new Date();
            createdAt.setUTCHours(12, 0, 0, 0);
            createdAt.setUTCDate(createdAt.getUTCDate() - daysAgo);
            const historicalPrice = currentPrice * (1 + (historyIndex - 2) * 0.04);
            const history = await prisma.productPrice.findFirst({
                where: { product_id: savedProduct.id, created_at: createdAt },
            });

            if (history) {
                await prisma.productPrice.update({
                    where: { id: history.id },
                    data: { price: historicalPrice.toFixed(2) },
                });
            } else {
                await prisma.productPrice.create({
                    data: {
                        product_id: savedProduct.id,
                        price: historicalPrice.toFixed(2),
                        created_at: createdAt,
                    },
                });
            }
        }
    }

    const decreeFixtures = [
        {
            title: "Rationner la réserve de charbon d'urgence",
            description:
                "Réserver le charbon pour la chaudière et l'infirmerie jusqu'à la prochaine livraison.",
            expiration: new Date("2027-01-15T23:59:59.000Z"),
            open: true,
        },
        {
            title: "Fermer le tunnel de service est",
            description:
                "Le tunnel de service est reste fermé en attendant les réparations structurelles.",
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

    const voteFixtures = [
        { decreeTitle: decreeFixtures[0].title, userId: seededUsers[0].id, vote: true },
        { decreeTitle: decreeFixtures[0].title, userId: seededUsers[1].id, vote: false },
        { decreeTitle: decreeFixtures[1].title, userId: seededUsers[0].id, vote: true },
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
        "Seeded 3 accounts, 4 categories, 10 categorized products with price history, 2 promo codes, 2 decrees with votes, 4 events, and 30 copper values.",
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
