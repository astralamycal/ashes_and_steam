import { Prisma } from "../../generated/prisma/client.ts";
import type {
    CreateCategoryInput,
    UpdateCategoryInput,
} from "../shared/schemas/category.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const categorySelect = { id: true, name: true } as const;
type CategoryRecord = Prisma.CategoryGetPayload<{ select: typeof categorySelect }>;

interface CategoryDatabase {
    category: {
        findMany(args: {
            orderBy: { name: "asc" };
            select: typeof categorySelect;
        }): Promise<CategoryRecord[]>;
        create(args: {
            data: CreateCategoryInput;
            select: typeof categorySelect;
        }): Promise<CategoryRecord>;
        update(args: {
            where: { id: number };
            data: UpdateCategoryInput;
            select: typeof categorySelect;
        }): Promise<CategoryRecord>;
        delete(args: {
            where: { id: number };
            select: typeof categorySelect;
        }): Promise<CategoryRecord>;
    };
}

export interface CategoryServiceContract {
    listCategories(): Promise<CategoryRecord[]>;
    createCategory(input: CreateCategoryInput): Promise<CategoryRecord>;
    updateCategory(id: number, input: UpdateCategoryInput): Promise<CategoryRecord>;
    deleteCategory(id: number): Promise<CategoryRecord>;
}

export class CategoryService implements CategoryServiceContract {
    constructor(private readonly db: CategoryDatabase = getPrismaClient()) {}

    listCategories(): Promise<CategoryRecord[]> {
        return this.db.category.findMany({ orderBy: { name: "asc" }, select: categorySelect });
    }

    async createCategory(input: CreateCategoryInput): Promise<CategoryRecord> {
        try {
            return await this.db.category.create({ data: input, select: categorySelect });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async updateCategory(id: number, input: UpdateCategoryInput): Promise<CategoryRecord> {
        try {
            return await this.db.category.update({
                where: { id },
                data: input,
                select: categorySelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async deleteCategory(id: number): Promise<CategoryRecord> {
        try {
            return await this.db.category.delete({ where: { id }, select: categorySelect });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    private mapDatabaseError(error: unknown): unknown {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return new ApiServiceError(404, "CATEGORY_NOT_FOUND", "Category does not exist");
            }
            if (error.code === "P2002") {
                return new ApiServiceError(
                    409,
                    "CATEGORY_NAME_TAKEN",
                    "Category name already exists",
                );
            }
            if (error.code === "P2003") {
                return new ApiServiceError(
                    409,
                    "CATEGORY_IN_USE",
                    "Category cannot be deleted while products use it",
                );
            }
        }
        return error;
    }
}
