import type { RequestHandler } from "express";
import type {
    CreateCategoryInput,
    UpdateCategoryInput,
} from "../../shared/schemas/category.schema.ts";
import { toCategoryDto } from "../../mappers/catalog.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import {
    CategoryService,
    type CategoryServiceContract,
} from "../../services/catalog/CategoryService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class CategoryController {
    private service?: CategoryServiceContract;

    constructor(service?: CategoryServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const categories = await this.getService().listCategories();
            res.status(200).json({ data: categories.map(toCategoryDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateCategoryInput> = async (req, res, next) => {
        try {
            const category = await this.getService().createCategory(req.body);
            res.status(201).json({ data: toCategoryDto(category) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateCategoryInput> = async (req, res, next) => {
        try {
            const category = await this.getService().updateCategory(
                parseIdParam(req.params.categoryId, "Category ID"),
                req.body,
            );
            res.status(200).json({ data: toCategoryDto(category) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const category = await this.getService().deleteCategory(
                parseIdParam(req.params.categoryId, "Category ID"),
            );
            res.status(200).json({ data: toCategoryDto(category) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): CategoryServiceContract {
        this.service ??= new CategoryService();
        return this.service;
    }
}
