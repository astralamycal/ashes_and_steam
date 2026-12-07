import { useState, type FormEvent } from "react";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import { formatCopper } from "../money.ts";
import type { Product } from "../shopTypes.ts";
import Button from "./Button.tsx";
import ConfirmDelete from "./ConfirmDelete.tsx";
import Field from "./Field.tsx";
import Message from "./Message.tsx";

// Rouge dans la maquette : en dessous, l'article est signalé en stock bas.
const LOW_STOCK = 5;

type ProductTableProps = { products: Product[]; canDelete: boolean; onChanged: () => void };

// Tableau des articles partagé : l'éditeur ne change que le prix et le stock, l'admin peut aussi supprimer.
export default function ProductTable({ products, canDelete, onChanged }: ProductTableProps) {
    const [editing, setEditing] = useState<number | null>(null);
    const [toDelete, setToDelete] = useState<Product | null>(null);
    const [search, setSearch] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const action = useAdminAction(onChanged);

    const categories = [...new Map(products.map((p) => [p.category.id, p.category])).values()];
    const shown = products.filter(
        (p) =>
            p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
            (categoryId === "" || String(p.category.id) === categoryId),
    );

    async function save(event: FormEvent<HTMLFormElement>, product: Product) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const saved = await action.run(
            () =>
                api(`/products/${product.id}`, {
                    method: "PATCH",
                    body: {
                        unit_price: Number(form.get("unit_price")),
                        stock: Number(form.get("stock")),
                    },
                }),
            "Impossible d'enregistrer : le prix a au plus deux décimales, le stock est un entier.",
        );
        if (saved) setEditing(null);
    }

    return (
        <>
            <p>
                <label>
                    Rechercher un article{" "}
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </label>{" "}
                <label>
                    Catégorie{" "}
                    <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                        <option value="">Toutes les catégories</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                </label>
            </p>
            {action.error && <Message variant="error">{action.error}</Message>}
            {shown.length === 0 ? (
                <Message variant="empty">Aucun article ne correspond.</Message>
            ) : (
                <table>
                    <caption>Articles du comptoir</caption>
                    <thead>
                        <tr>
                            <th scope="col">Article</th>
                            <th scope="col">Catégorie</th>
                            <th scope="col">Prix</th>
                            <th scope="col">Stock</th>
                            <th scope="col">Vues</th>
                            <th scope="col">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((product) =>
                            editing === product.id ? (
                                <tr key={product.id}>
                                    <td colSpan={6}>
                                        <form onSubmit={(event) => save(event, product)}>
                                            <p>Modifier « {product.name} »</p>
                                            <Field
                                                label="Prix (CPR)"
                                                name="unit_price"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                defaultValue={product.unit_price}
                                                required
                                            />
                                            <Field
                                                label="Stock"
                                                name="stock"
                                                type="number"
                                                min="0"
                                                step="1"
                                                defaultValue={product.stock}
                                                required
                                            />
                                            <Button type="submit">Enregistrer</Button>
                                            <Button
                                                variant="secondary"
                                                onClick={() => setEditing(null)}
                                            >
                                                Annuler
                                            </Button>
                                        </form>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={product.id}>
                                    <th scope="row">{product.name}</th>
                                    <td>{product.category.name}</td>
                                    <td>{formatCopper(product.unit_price)}</td>
                                    <td>
                                        {product.stock}
                                        {product.stock < LOW_STOCK && <strong> (stock bas)</strong>}
                                    </td>
                                    <td>{product.vue}</td>
                                    <td>
                                        <Button
                                            variant="secondary"
                                            aria-label={`Modifier ${product.name}`}
                                            onClick={() => setEditing(product.id)}
                                        >
                                            Modifier
                                        </Button>
                                        {canDelete && (
                                            <Button
                                                className="button-danger"
                                                aria-label={`Supprimer ${product.name}`}
                                                onClick={() => setToDelete(product)}
                                            >
                                                Supprimer
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ),
                        )}
                    </tbody>
                </table>
            )}
            <p>
                Stock bas : moins de {LOW_STOCK} unités. Chaque modification est inscrite dans les
                logs.
            </p>
            <ConfirmDelete
                target={toDelete?.name ?? null}
                onClose={() => setToDelete(null)}
                onConfirm={() =>
                    toDelete &&
                    action.run(
                        () => api(`/products/${toDelete.id}`, { method: "DELETE" }),
                        "Impossible de supprimer cet article.",
                    )
                }
            />
        </>
    );
}
