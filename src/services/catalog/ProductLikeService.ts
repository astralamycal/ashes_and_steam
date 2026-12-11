import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { isPrismaErrorCode } from "../../utils/PrismaErrors.ts";
import { signalPriceChange } from "../economy/pricing.ts";

interface ProductLikeOperations {
    product: {
        findUnique(args: {
            where: { id: number };
            select: { id: true; like: true };
        }): Promise<{ id: number; like: number } | null>;
        update(args: {
            where: { id: number };
            data: { like: number };
            select: { id: true; like: true };
        }): Promise<{ id: number; like: number }>;
    };
    productLike: {
        findUnique(args: {
            where: { product_id_user_id: { product_id: number; user_id: number } };
        }): Promise<{ id: number } | null>;
        create(args: { data: { product_id: number; user_id: number } }): Promise<{ id: number }>;
        delete(args: {
            where: { product_id_user_id: { product_id: number; user_id: number } };
        }): Promise<{ id: number }>;
        count(args: { where: { product_id: number } }): Promise<number>;
    };
}

interface ProductLikeDatabase {
    $transaction<T>(
        callback: (transaction: ProductLikeOperations) => Promise<T>,
        options: { isolationLevel: "Serializable" },
    ): Promise<T>;
}

export interface ProductLikeState {
    productId: number;
    likes: number;
    liked: boolean;
}

export interface ProductLikeServiceContract {
    likeProduct(productId: number, userId: number): Promise<ProductLikeState>;
    unlikeProduct(productId: number, userId: number): Promise<ProductLikeState>;
}

export class ProductLikeService implements ProductLikeServiceContract {
    constructor(private readonly db: ProductLikeDatabase = getPrismaClient()) {}

    async likeProduct(productId: number, userId: number): Promise<ProductLikeState> {
        const state = await this.db
            .$transaction(
                async (transaction) => {
                    await this.requireProduct(transaction, productId);
                    const key = { product_id: productId, user_id: userId };
                    const existing = await transaction.productLike.findUnique({
                        where: { product_id_user_id: key },
                    });
                    if (!existing) {
                        await transaction.productLike.create({ data: key });
                    }
                    const likes = await transaction.productLike.count({
                        where: { product_id: productId },
                    });
                    await transaction.product.update({
                        where: { id: productId },
                        data: { like: likes },
                        select: { id: true, like: true },
                    });
                    return { productId, likes, liked: true };
                },
                { isolationLevel: "Serializable" },
            )
            .catch((error: unknown) => {
                if (isPrismaErrorCode(error, "P2002")) {
                    throw new ApiServiceError(409, "ALREADY_LIKED", "Product is already liked");
                }
                throw error;
            });
        await signalPriceChange([productId]);
        return state;
    }

    async unlikeProduct(productId: number, userId: number): Promise<ProductLikeState> {
        const state = await this.db.$transaction(
            async (transaction) => {
                await this.requireProduct(transaction, productId);
                const key = { product_id: productId, user_id: userId };
                const existing = await transaction.productLike.findUnique({
                    where: { product_id_user_id: key },
                });
                if (!existing) {
                    throw new ApiServiceError(404, "LIKE_NOT_FOUND", "Product like does not exist");
                }
                await transaction.productLike.delete({ where: { product_id_user_id: key } });
                const likes = await transaction.productLike.count({
                    where: { product_id: productId },
                });
                await transaction.product.update({
                    where: { id: productId },
                    data: { like: likes },
                    select: { id: true, like: true },
                });
                return { productId, likes, liked: false };
            },
            { isolationLevel: "Serializable" },
        );
        await signalPriceChange([productId]);
        return state;
    }

    private async requireProduct(
        transaction: ProductLikeOperations,
        productId: number,
    ): Promise<{ id: number; like: number }> {
        const product = await transaction.product.findUnique({
            where: { id: productId },
            select: { id: true, like: true },
        });
        if (!product) {
            throw new ApiServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist");
        }
        return product;
    }
}
