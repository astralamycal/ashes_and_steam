import { ApiError } from "../middlewares/errors.ts";
import type { CreateProductInput, UpdateProductInput } from "../models/product.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";

type ProductClient = {
    product: {
        create(args: { data: any }): Promise<any>;
        findMany(args?: { where?: any }): Promise<any[]>;
        findUnique(args: { where: any }): Promise<any>;
        update(args: { where: any; data: any }): Promise<any>;
        delete(args: { where: any }): Promise<any>;
    };
};

const UNIQUE_CONSTRAINT_ERROR_CODE = "P2002";
const RECORD_NOT_FOUND_ERROR_CODE = "P2025";

export class ProductService {
    constructor(private readonly client: ProductClient = getPrismaClient()) {}

    createProduct(data: CreateProductInput) {
        return this.run(() => this.client.product.create({ data }));
    }

    getAllProducts() {
        return this.client.product.findMany();
    }

    getProductById(id: number) {
        return this.client.product.findUnique({ where: { id } });
    }

    updateProduct(id: number, data: UpdateProductInput) {
        return this.run(() => this.client.product.update({ where: { id }, data }));
    }

    deleteProduct(id: number) {
        return this.run(() => this.client.product.delete({ where: { id } }));
    }

    likeProduct(id: number) {
        return this.run(() =>
            this.client.product.update({ where: { id }, data: { like: { increment: 1 } } }),
        );
    }

    viewProduct(id: number) {
        return this.run(() =>
            this.client.product.update({ where: { id }, data: { vue: { increment: 1 } } }),
        );
    }

    private async run<T>(operation: () => Promise<T>): Promise<T> {
        try {
            return await operation();
        } catch (error) {
            throw toApiError(error);
        }
    }
}

function toApiError(error: unknown): unknown {
    if (hasErrorCode(error, UNIQUE_CONSTRAINT_ERROR_CODE)) {
        return new ApiError(
            409,
            "PRODUCT_ALREADY_EXISTS",
            "A product with this name already exists",
        );
    }

    if (hasErrorCode(error, RECORD_NOT_FOUND_ERROR_CODE)) {
        return productNotFoundError();
    }
    return error;
}

function hasErrorCode(error: unknown, code: string): boolean {
    return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
export function productNotFoundError(): ApiError {
    return new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found");
}
