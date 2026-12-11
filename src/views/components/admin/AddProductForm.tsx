import type { FormEvent } from "react";
import { useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import type { Category } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import Button from "../ui/Button.tsx";
import Field from "../ui/Field.tsx";
import Loaded from "../ui/Loaded.tsx";
import Message from "../ui/Message.tsx";

// « + Ajouter un article » : bouton dépliable partagé par les articles admin et l'atelier de l'éditeur.
export default function AddProductForm({ onCreated }: { onCreated: () => void }) {
    const categories = useApi<Category[]>("/categories");
    const action = useAdminAction(onCreated);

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
        <>
            <details className="admin-add">
                <summary>+ Ajouter un article</summary>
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
                    <Field
                        label="URL ou chemin de l'image"
                        name="image_url"
                        type="text"
                        placeholder="/images/products/lanterne.png"
                        required
                    />
                    <Button type="submit">Créer l'article</Button>
                </form>
            </details>
            {action.error && <Message variant="error">{action.error}</Message>}
        </>
    );
}
