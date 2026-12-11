import { Prisma } from "../../../generated/prisma/client.ts";
import type {
    CreateProductInput,
    UpdateProductInput,
} from "../../shared/schemas/product.schema.ts";
import type { AuthenticatedRole } from "../../middlewares/auth.ts";

export const productSelect = {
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

export type ProductRecord = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

export const productPriceHistorySelect = {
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

export interface ProductDatabase extends ProductOperations {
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
