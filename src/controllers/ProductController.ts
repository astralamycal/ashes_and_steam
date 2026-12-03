
import { Request, Response } from "express";
import { ProductService } from "../services/ProductService.ts";

export class ProductController {
    constructor(
        private readonly productService: ProductService = new ProductService()
    ) {}

    async createProduct(req: Request, res: Response) {
        try {
            const product = await this.productService.createProduct(req.body);
            return res.status(201).json(product);
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors de la création du produit."
            });
        }
    }

    
	async getAllProducts(req: Request, res: Response) {
		try {
			const products = await this.productService.getAllProducts();
			return res.status(200).json(products);
		} catch (error) {
			console.error("Erreur getAllProducts :", error);

			return res.status(500).json({
				message: "Erreur lors de la récupération des produits.",
				error: error instanceof Error ? error.message : error
			});
		}
	}


    async getProductById(req: Request, res: Response) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: "ID invalide." });
            }

            const product = await this.productService.getProductById(id);

            if (!product) {
                return res.status(404).json({ message: "Produit introuvable." });
            }

            return res.status(200).json(product);
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors de la récupération du produit."
            });
        }
    }

    async updateProduct(req: Request, res: Response) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: "ID invalide." });
            }

            const product = await this.productService.updateProduct(id, req.body);

            return res.status(200).json(product);
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors de la modification du produit."
            });
        }
    }

    async deleteProduct(req: Request, res: Response) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: "ID invalide." });
            }

            await this.productService.deleteProduct(id);

            return res.status(204).send();
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors de la suppression du produit."
            });
        }
    }

    async likeProduct(req: Request, res: Response) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: "ID invalide." });
            }

            const product = await this.productService.likeProduct(id);
            return res.status(200).json(product);
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors du like du produit."
            });
        }
    }

    async viewProduct(req: Request, res: Response) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: "ID invalide." });
            }

            const product = await this.productService.viewProduct(id);
            return res.status(200).json(product);
        } catch (error) {
            return res.status(500).json({
                message: "Erreur lors de l'incrémentation des vues."
            });
        }
    }
}
