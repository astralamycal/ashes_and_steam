import type { FormEvent } from "react";
import { useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import ProductTable from "../../components/ProductTable.tsx";
import type { Category, Product } from "../../shopTypes.ts";
import { useApi } from "../../useApi.ts";
import "../../assets/styles/admin-products.css";

export default function AdminProductsPage() {
    const products = useApi<Product[]>("/products");
    const categories = useApi<Category[]>("/categories");
    const action = useAdminAction(products.retry);

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const created = await action.run(
            () =>
                api("/products", {
                    method: "POST",
                    body: {
                        name: data.get("name"),
                        description: data.get("description"),
                        categoryId: Number(data.get("category_id")),
                        unitPrice: Number(data.get("unit_price")).toFixed(2),
                        stock: Number(data.get("stock")),
                        imageUrl: data.get("image_url"),
                    },
                }),
            "Impossible de créer l'article : vérifiez le prix, le stock et l'URL de l'image.",
        );
        if (created) form.reset();
    }

    return (
        <section className="admin-page admin-products">
            <h1>Articles</h1>
            <p className="admin-subtitle">
                Catalogue du comptoir : prix, stock, vues. Ajouter, modifier ou supprimer un
                article.
            </p>
            <details className="admin-add">
                <summary>Ajouter un article</summary>
                <form onSubmit={create}>
                    <Field label="Nom" name="name" required maxLength={100} />
                    <Field
                        label="Description"
                        name="description"
                        multiline
                        required
                        maxLength={2000}
                    />
                    <Loaded state={categories}>
                        {(list) => (
                            <div className="field">
                                <label className="field-label" htmlFor="product-category">
                                    Catégorie
                                </label>
                                <select
                                    id="product-category"
                                    name="category_id"
                                    className="field-control"
                                    required
                                >
                                    {list.map((category) => (
                                        <option key={category.id} value={category.id}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </Loaded>
                    <Field
                        label="Prix (Cu)"
                        name="unit_price"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                    />
                    <Field label="Stock" name="stock" type="number" min="0" step="1" required />
                    <Field label="URL de l'image" name="image_url" type="url" required />
                    <Button type="submit">Créer l'article</Button>
                </form>
            </details>
            {action.error && <Message variant="error">{action.error}</Message>}
            <Loaded state={products}>
                {(list) => <ProductTable products={list} canDelete onChanged={products.retry} />}
            </Loaded>
        </section>
    );
}
