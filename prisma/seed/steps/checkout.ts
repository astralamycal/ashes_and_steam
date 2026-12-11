import type { PrismaClient } from "../../../generated/prisma/client.ts";

// Un code promo actif (STEAM10) et un code expiré (OLD_STEAM5).
export async function seedPromoCodes(prisma: PrismaClient) {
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
    return promoCode;
}

export async function authorizePromoCode(
    prisma: PrismaClient,
    userId: number,
    promoCodeId: number,
) {
    await prisma.user.update({
        where: { id: userId },
        data: { authorized_code: { connect: { id: promoCodeId } } },
    });
}
