import { useState, type FormEvent } from "react";
import { useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import { formatCopper } from "../../utils/money.ts";
import type { Product } from "../../api/shopTypes.ts";
import { useFitCount } from "../../hooks/useFitCount.ts";
import Button from "../ui/Button.tsx";
import ConfirmDelete from "../ui/ConfirmDelete.tsx";
import Field from "../ui/Field.tsx";
import { Trend } from "../shop/ProductCard.tsx";
import FillerRows from "../ui/FillerRows.tsx";
import Message from "../ui/Message.tsx";
import Pagination from "../ui/Pagination.tsx";

// Rouge dans la maquette : en dessous, l'article est signalé en stock bas.
const LOW_STOCK = 5;
// Lignes affichées avant la mesure de l'écran, et sur mobile.
const PAGE_SIZE = 7;

type ProductTableProps = { products: Product[]; canDelete: boolean; onChanged: () => void };

// Tableau des articles partagé : l'éditeur ne change que le prix et le stock, l'admin peut aussi supprimer.
export default function ProductTable({ products, canDelete, onChanged }: ProductTableProps) {
    const [editing, setEditing] = useState<number | null>(null);
    const [toDelete, setToDelete] = useState<Product | null>(null);
    const [search, setSearch] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [page, setPage] = useState(0);
    const [fit, pageSize] = useFitCount(PAGE_SIZE, "tbody tr");
    const action = useAdminAction(onChanged);

    const categories = [...new Map(products.map((p) => [p.category.id, p.category])).values()];
    const matching = products
        .filter(
            (p) =>
                p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
                (categoryId === "" || String(p.category.id) === categoryId),
        )
        .sort((a, b) => b.likeCount - a.likeCount);
    const current = Math.min(page, Math.max(0, Math.ceil(matching.length / pageSize) - 1));
    const shown = matching.slice(current * pageSize, (current + 1) * pageSize);

    async function save(event: FormEvent<HTMLFormElement>, product: Product) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const saved = await action.run(
            () =>
                api(`/products/${product.id}`, {
                    method: "PATCH",
                    body: {
                        unitPrice: Number(form.get("unit_price")).toFixed(2),
                        stock: Number(form.get("stock")),
                    },
                }),
            "Impossible d'enregistrer : le prix a au plus deux décimales, le stock est un entier.",
        );
        if (saved) setEditing(null);
    }

    return (
        <>
            <div className="admin-toolbar">
                <label className="admin-toolbar-search">
                    <span className="visually-hidden">Rechercher un article</span>
                    <input
                        type="search"
                        placeholder="Rechercher un article…"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(0);
                        }}
                    />
                </label>
                <label>
                    <span className="visually-hidden">Catégorie</span>
                    <select
                        value={categoryId}
                        onChange={(e) => {
                            setCategoryId(e.target.value);
                            setPage(0);
                        }}
                    >
                        <option value="">Toutes les catégories</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span className="visually-hidden">Tri</span>
                    <select>
                        <option>Trier : popularité</option>
                    </select>
                </label>
            </div>
            {action.error && <Message variant="error">{action.error}</Message>}
            <div className="admin-fit-box" ref={fit}>
                {shown.length === 0 ? (
                    <Message variant="empty">Aucun article ne correspond.</Message>
                ) : (
                    <table>
                        <caption className="visually-hidden">Articles du comptoir</caption>
                        <thead>
                            <tr>
                                <td />
                                <th scope="col">Article</th>
                                <th scope="col">Catégorie</th>
                                <th scope="col">Prix</th>
                                <th scope="col">Stock</th>
                                <th scope="col">Tendance</th>
                                <th scope="col">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((product) =>
                                editing === product.id ? (
                                    <tr key={product.id}>
                                        <td colSpan={7}>
                                            <form onSubmit={(event) => save(event, product)}>
                                                <p>Modifier « {product.name} »</p>
                                                <Field
                                                    label="Prix (Cu)"
                                                    name="unit_price"
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    defaultValue={product.unitPrice}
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
                                        <td className="admin-thumb-cell">
                                            <span className="admin-thumb">
                                                <img src={product.imageUrl} alt="" />
                                            </span>
                                        </td>
                                        <th scope="row">{product.name}</th>
                                        <td>{product.category.name}</td>
                                        <td>{formatCopper(product.unitPrice)}</td>
                                        <td>
                                            {product.stock < LOW_STOCK ? (
                                                <strong>
                                                    <span className="visually-hidden">
                                                        Stock bas :{" "}
                                                    </span>
                                                    {product.stock}
                                                </strong>
                                            ) : (
                                                product.stock
                                            )}
                                        </td>
                                        <td>
                                            {product.trend === undefined ? (
                                                "N/A"
                                            ) : (
                                                <Trend value={product.trend} />
                                            )}
                                        </td>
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
                            <FillerRows count={pageSize - shown.length} columns={7} />
                        </tbody>
                    </table>
                )}
            </div>
            <Pagination
                noun="Articles"
                total={matching.length}
                limit={pageSize}
                offset={current * pageSize}
                onChange={(offset) => setPage(Math.floor(offset / pageSize))}
            >
                Rouge = stock bas (moins de {LOW_STOCK})
            </Pagination>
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
