import { Prisma } from "../../generated/prisma/client.ts";
import type {
    CreateCategoryInput,
    UpdateCategoryInput,
} from "../shared/schemas/category.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { mapPrismaError, type PrismaErrorMappings } from "../utils/PrismaErrors.ts";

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
            throw mapPrismaError(error, categoryPrismaErrors);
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
            throw mapPrismaError(error, categoryPrismaErrors);
        }
    }

    async deleteCategory(id: number): Promise<CategoryRecord> {
        try {
            return await this.db.category.delete({ where: { id }, select: categorySelect });
        } catch (error) {
            throw mapPrismaError(error, categoryPrismaErrors);
        }
    }
}

const categoryPrismaErrors: PrismaErrorMappings = {
    P2025: { status: 404, code: "CATEGORY_NOT_FOUND", message: "Category does not exist" },
    P2002: { status: 409, code: "CATEGORY_NAME_TAKEN", message: "Category name already exists" },
    P2003: {
        status: 409,
        code: "CATEGORY_IN_USE",
        message: "Category cannot be deleted while products use it",
    },
};
