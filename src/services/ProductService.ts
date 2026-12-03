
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

export class ProductService {
    constructor(
        private readonly client: ProductClient = getPrismaClient()
    ) {}

    // Créer un produit
    createProduct(data: any) {
        return this.client.product.create({
            data
        });
    }

    // Récupérer tous les produits
    getAllProducts() {
        return this.client.product.findMany();
    }

    // Récupérer un produit par son ID
    getProductById(id: number) {
        return this.client.product.findUnique({
            where: { id }
        });
    }

    // Modifier un produit
    updateProduct(id: number, data: any) {
        return this.client.product.update({
            where: { id },
            data
        });
    }

    // Supprimer un produit
    deleteProduct(id: number) {
        return this.client.product.delete({
            where: { id }
        });
    }

    // Incrémenter les likes
    likeProduct(id: number) {
        return this.client.product.update({
            where: { id },
            data: {
                like: { increment: 1 }
            }
        });
    }

    // Incrémenter les vues
    viewProduct(id: number) {
        return this.client.product.update({
            where: { id },
            data: {
                vue: { increment: 1 }
            }
        });
    }
}
