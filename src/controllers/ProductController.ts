import type { Request, Response } from "express";
import { ApiError } from "../middlewares/errors.ts";
import { ProductService, productNotFoundError } from "../services/ProductService.ts";

export class ProductController {
    constructor(private readonly productService: ProductService = new ProductService()) {}

    async createProduct(req: Request, res: Response) {
        const product = await this.productService.createProduct(req.body);
        res.status(201).json({ data: product });
    }

    async getAllProducts(_req: Request, res: Response) {
        const products = await this.productService.getAllProducts();
        res.status(200).json({ data: products });
    }

    async getProductById(req: Request, res: Response) {
        const product = await this.productService.getProductById(parseProductId(req.params.id));
        if (!product) {
            throw productNotFoundError();
        }
        res.status(200).json({ data: product });
    }

    async updateProduct(req: Request, res: Response) {
        const product = await this.productService.updateProduct(
            parseProductId(req.params.id),
            req.body,
        );
        res.status(200).json({ data: product });
    }

    async deleteProduct(req: Request, res: Response) {
        await this.productService.deleteProduct(parseProductId(req.params.id));
        res.status(204).send();
    }

    async likeProduct(req: Request, res: Response) {
        const product = await this.productService.likeProduct(parseProductId(req.params.id));
        res.status(200).json({ data: product });
    }

    async viewProduct(req: Request, res: Response) {
        const product = await this.productService.viewProduct(parseProductId(req.params.id));
        res.status(200).json({ data: product });
    }
}

function parseProductId(value: string | string[] | undefined): number {
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        throw new ApiError(400, "INVALID_ID", "Product id must be a positive integer");
    }

    return Number(value);
}
