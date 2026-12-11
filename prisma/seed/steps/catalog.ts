import type { PrismaClient } from "../../../generated/prisma/client.ts";
import { categories, products } from "../data/catalog.ts";

export async function seedCatalog(prisma: PrismaClient) {
    const categoryIds = new Map<string, number>();
    for (const category of categories) {
        const savedCategory = await prisma.category.upsert({
            where: { name: category.name },
            update: {},
            create: category,
        });
        categoryIds.set(category.name, savedCategory.id);
    }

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
}
