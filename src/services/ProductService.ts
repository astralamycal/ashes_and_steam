import { Prisma } from "../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { CreateProductInput, UpdateProductInput } from "../shared/schemas/product.schema.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { logEvent } from "./LogService.ts";
import { signalPriceChange } from "./pricing.ts";
import type { AuthenticatedRole } from "../middlewares/auth.ts";
import { alertPriceService, type AlertPriceService } from "./AlertPriceService.ts";
import { mapPrismaError, type PrismaErrorMappings } from "../utils/PrismaErrors.ts";

const productSelect = {
    id: true,
    name: true,
    description: true,
    category_id: true,
    unit_price: true,
    stock: true,
    image_url: true,
    like: true,
    vue: true,
    category: { select: { id: true, name: true } },
} as const;

type ProductRecord = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

const productPriceHistorySelect = {
    id: true,
    price: true,
    created_at: true,
} as const;

type ProductPriceHistoryRecord = Prisma.ProductPriceGetPayload<{
    select: typeof productPriceHistorySelect;
}>;

export interface ProductPriceHistoryEntry {
    id: number;
    price: string;
    createdAt: Date;
}

interface ProductOperations {
    product: {
        findMany(args: {
            orderBy: { id: "asc" };
            select: typeof productSelect;
            where?: { productLikes: { some: { user_id: number } } };
        }): Promise<ProductRecord[]>;
        findUnique(args: {
            where: { id: number };
            select: typeof productSelect;
        }): Promise<ProductRecord | null>;
        create(args: {
            data: {
                name: string;
                description: string;
                category_id: number;
                unit_price: string;
                stock: number;
                image_url: string;
                base_price: string;
            };
            select: typeof productSelect;
        }): Promise<ProductRecord>;
        update(args: {
            where: { id: number };
            data:
                | {
                      name?: string;
                      description?: string;
                      category_id?: number;
                      unit_price?: string;
                      base_price?: string;
                      stock?: number;
                      image_url?: string;
                  }
                | { vue: { increment: number } };
            select: typeof productSelect;
        }): Promise<ProductRecord>;
        delete(args: {
            where: { id: number };
            select: typeof productSelect;
        }): Promise<ProductRecord>;
    };
    productPrice: {
        create(args: { data: { product_id: number; price: string } }): Promise<unknown>;
        findMany(args: {
            where: { product_id: number };
            orderBy: { created_at: "asc" };
            select: typeof productPriceHistorySelect;
        }): Promise<ProductPriceHistoryRecord[]>;
    };
}

interface ProductDatabase extends ProductOperations {
    category: {
        findUnique(args: {
            where: { id: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
    };
    $transaction<T>(callback: (transaction: ProductOperations) => Promise<T>): Promise<T>;
}

export interface ProductServiceContract {
    listProducts(): Promise<ProductRecord[]>;
    listLikedProducts(userId: number): Promise<ProductRecord[]>;
    getProduct(id: number, options?: { countView: boolean }): Promise<ProductRecord>;
    getProductPriceHistory(id: number): Promise<ProductPriceHistoryEntry[]>;
    createProduct(input: CreateProductInput): Promise<ProductRecord>;
    updateProduct(
        id: number,
        input: UpdateProductInput,
        role: AuthenticatedRole,
    ): Promise<ProductRecord>;
    deleteProduct(id: number): Promise<ProductRecord>;
}

export class ProductService implements ProductServiceContract {
    constructor(
        private readonly db: ProductDatabase = getPrismaClient() as unknown as ProductDatabase,
        private readonly alertPrices: Pick<
            AlertPriceService,
            "getEffectivePrice" | "getMemoryPriceHistory" | "updateProductPrice" | "forgetProduct"
        > = alertPriceService,
    ) {}

    async listProducts(): Promise<ProductRecord[]> {
        const products = await this.db.product.findMany({
            orderBy: { id: "asc" },
            select: productSelect,
        });
        return products.map((product) => this.withEffectivePrice(product));
    }

    async listLikedProducts(userId: number): Promise<ProductRecord[]> {
        const products = await this.db.product.findMany({
            where: { productLikes: { some: { user_id: userId } } },
            orderBy: { id: "asc" },
            select: productSelect,
        });
        return products.map((product) => this.withEffectivePrice(product));
    }

    async getProduct(id: number, options = { countView: false }): Promise<ProductRecord> {
        if (!options.countView) {
            const product = await this.db.product.findUnique({
                where: { id },
                select: productSelect,
            });
            if (!product) {
                throw new ApiServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist");
            }
            return this.withEffectivePrice(product);
        }

        let product: ProductRecord;
        try {
            product = await this.db.product.update({
                where: { id },
                data: { vue: { increment: 1 } },
                select: productSelect,
            });
        } catch (error) {
            throw mapPrismaError(error, productPrismaErrors);
        }
        return this.withEffectivePrice(await this.withRefreshedPrice(product));
    }

    async getProductPriceHistory(id: number): Promise<ProductPriceHistoryEntry[]> {
        const product = await this.db.product.findUnique({
            where: { id },
            select: productSelect,
        });
        if (!product) {
            throw new ApiServiceError(404, "PRODUCT_NOT_FOUND", "Product does not exist");
        }
        const history = await this.db.productPrice.findMany({
            where: { product_id: id },
            orderBy: { created_at: "asc" },
            select: productPriceHistorySelect,
        });
        const persistedHistory = history.map((entry) => ({
            id: entry.id,
            price: entry.price.toFixed(2),
            createdAt: entry.created_at,
        }));
        return [...persistedHistory, ...this.alertPrices.getMemoryPriceHistory(id)].sort(
            (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
        );
    }

    async createProduct(input: CreateProductInput): Promise<ProductRecord> {
        const category = await this.db.category.findUnique({
            where: { id: input.categoryId },
            select: { id: true },
        });
        if (!category) {
            throw new ApiServiceError(404, "CATEGORY_NOT_FOUND", "Category does not exist");
        }

        try {
            return await this.db.$transaction(async (transaction) => {
                const product = await transaction.product.create({
                    data: {
                        name: input.name,
                        description: input.description,
                        category_id: input.categoryId,
                        unit_price: input.unitPrice,
                        stock: input.stock,
                        image_url: input.imageUrl,
                        base_price: input.unitPrice,
                    },
                    select: productSelect,
                });
                await transaction.productPrice.create({
                    data: { product_id: product.id, price: input.unitPrice },
                });
                return product;
            });
        } catch (error) {
            throw mapPrismaError(error, productPrismaErrors);
        }
    }

    async updateProduct(
        id: number,
        input: UpdateProductInput,
        role: AuthenticatedRole,
    ): Promise<ProductRecord> {
        if (
            role !== "Admin" &&
            (role !== "Editor" ||
                Object.keys(input).some((field) => field !== "unitPrice" && field !== "stock"))
        ) {
            throw new ApiServiceError(
                403,
                "PRODUCT_UPDATE_FORBIDDEN",
                "Editors may only update product price and stock",
            );
        }

        if (input.categoryId !== undefined) {
            const category = await this.db.category.findUnique({
                where: { id: input.categoryId },
                select: { id: true },
            });
            if (!category) {
                throw new ApiServiceError(404, "CATEGORY_NOT_FOUND", "Category does not exist");
            }
        }

        let product: ProductRecord;
        const { categoryId, unitPrice, imageUrl, ...data } = input;
        try {
            product = await this.db.$transaction(async (transaction) => {
                const product = await transaction.product.update({
                    where: { id },
                    data: {
                        ...data,
                        ...(categoryId === undefined ? {} : { category_id: categoryId }),
                        ...(unitPrice === undefined ? {} : { base_price: unitPrice }),
                        ...(imageUrl === undefined ? {} : { image_url: imageUrl }),
                    },
                    select: productSelect,
                });
                return product;
            });
        } catch (error) {
            throw mapPrismaError(error, productPrismaErrors);
        }

        if (unitPrice !== undefined || data.stock !== undefined) {
            product = await this.withRefreshedPrice(product);
        }
        if (unitPrice !== undefined) {
            await logEvent(Type.INFO, "Product price changed", LogCategory.MARKET);
        }

        return this.withEffectivePrice(product);
    }

    async deleteProduct(id: number): Promise<ProductRecord> {
        try {
            const product = await this.db.product.delete({ where: { id }, select: productSelect });
            this.alertPrices.forgetProduct(id);
            return product;
        } catch (error) {
            throw mapPrismaError(error, productPrismaErrors);
        }
    }

    private async withRefreshedPrice(product: ProductRecord): Promise<ProductRecord> {
        const [change] = await signalPriceChange([product.id]);
        return change ? { ...product, unit_price: new Prisma.Decimal(change.price) } : product;
    }

    private withEffectivePrice(product: ProductRecord): ProductRecord {
        const price = this.alertPrices.getEffectivePrice(product.id, product.unit_price);
        if (price === product.unit_price.toFixed(2)) return product;
        return { ...product, unit_price: new Prisma.Decimal(price) };
    }
}

const productPrismaErrors: PrismaErrorMappings = {
    P2025: { status: 404, code: "PRODUCT_NOT_FOUND", message: "Product does not exist" },
    P2002: { status: 409, code: "PRODUCT_NAME_TAKEN", message: "Product name already exists" },
    P2003: {
        status: 409,
        code: "PRODUCT_IN_USE",
        message: "Product cannot be deleted while referenced by a transaction",
    },
};
