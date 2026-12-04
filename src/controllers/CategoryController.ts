import type { RequestHandler } from "express";
import type { CreateCategoryInput, UpdateCategoryInput } from "../models/category.schema.ts";
import { CategoryService, type CategoryServiceContract } from "../services/CategoryService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class CategoryController {
    private service?: CategoryServiceContract;

    constructor(service?: CategoryServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listCategories() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const category = await this.getService().createCategory(
                req.body as CreateCategoryInput,
            );
            res.status(201).json({ data: category });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: RequestHandler = async (req, res, next) => {
        try {
            const category = await this.getService().updateCategory(
                parseIdParam(req.params.categoryId, "Category ID"),
                req.body as UpdateCategoryInput,
            );
            res.status(200).json({ data: category });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const category = await this.getService().deleteCategory(
                parseIdParam(req.params.categoryId, "Category ID"),
            );
            res.status(200).json({ data: category });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): CategoryServiceContract {
        this.service ??= new CategoryService();
        return this.service;
    }
}
