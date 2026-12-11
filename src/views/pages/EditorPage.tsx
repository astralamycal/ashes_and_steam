import { useCallback, useState, type FormEvent } from "react";
import type { CopperValueDto } from "../../shared/dto/index.ts";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import AddProductForm from "../components/AddProductForm.tsx";
import AdminCounter from "../components/AdminCounter.tsx";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import Pagination from "../components/Pagination.tsx";
import PriceChart from "../components/PriceChart.tsx";
import { formatCopper, formatPercent } from "../money.ts";
import type { Product } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import "../assets/styles/editor.css";

// Même seuil que le tableau admin : en dessous, le stock est signalé en rouge.
const LOW_STOCK = 5;
// Six lignes comme sur la maquette, puis autant que la hauteur de l'écran en laisse (sans défilement).
const DEFAULT_PAGE_SIZE = 6;
// Hauteur d'une ligne du tableau, fixée dans editor.css (les cartes, sous 1024 px, sont mesurées).
const ROW_HEIGHT = 56;

// Pas vertical d'une ligne : la plus haute ligne affichée, marge comprise (cartes de hauteur variable).
function rowStep(box: HTMLElement): number {
    const rows = [...box.querySelectorAll<HTMLElement>("tbody tr")];
    const steps = rows.map(
        (row) => row.offsetHeight + parseFloat(getComputedStyle(row).marginBottom),
    );
    return Math.max(ROW_HEIGHT, ...steps);
}
// En dessous, les articles sont des cartes et la page défile comme sur la maquette mobile.
const MOBILE = "(max-width: 767px)";

const copperDelta = (trend: string) => {
    const value = Number(trend);
    return `${value > 0 ? "▲" : value < 0 ? "▼" : "="} ${formatPercent(value)}`;
};

export default function EditorPage() {
    const products = useApi<Product[]>("/products");
    const copper = useApi<CopperValueDto[]>("/copper-values");
    const [editing, setEditing] = useState<number | null>(null);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    // Nombre de lignes qui tiennent dans la plaque, recalculé quand la fenêtre change de taille.
    const fitRows = useCallback((box: HTMLDivElement | null) => {
        if (!box) return;
        const observer = new ResizeObserver(() => {
            const header = box.querySelector("thead")?.offsetHeight ?? 0;
            const rows = Math.floor((box.clientHeight - header) / rowStep(box));
            setPageSize(window.matchMedia(MOBILE).matches ? DEFAULT_PAGE_SIZE : Math.max(1, rows));
        });
        observer.observe(box);
        return () => observer.disconnect();
    }, []);
    const update = useAdminAction(products.retry);
    const publish = useAdminAction(copper.retry);

    const all = products.data ?? [];
    const current = Math.min(page, Math.max(0, Math.ceil(all.length / pageSize) - 1));
    const pageRows = all.slice(current * pageSize, (current + 1) * pageSize);
    // La ligne de modification fait deux lignes de haut : on masque une autre ligne le temps de la saisie.
    const hidden = pageRows.length > 1 ? pageRows.findLast((p) => p.id !== editing) : undefined;
    const shown = pageRows.some((p) => p.id === editing)
        ? pageRows.filter((p) => p !== hidden)
        : pageRows;

    const history = [...(copper.data ?? [])].sort((a, b) => a.date.localeCompare(b.date));
    const latest = history.at(-1);

    async function save(event: FormEvent<HTMLFormElement>, product: Product) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const saved = await update.run(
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

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const value = Number(new FormData(form).get("value"));
        if (
            await publish.run(
                () => api("/copper-values", { method: "POST", body: { value } }),
                "Impossible de publier le cours.",
            )
        )
            form.reset();
    }

    return (
        <section className="admin-page editor">
            <h1>Atelier de l’éditeur</h1>
            <p className="admin-subtitle">Gérer vos articles et suivre le cours du cuivre</p>
            <AddProductForm onCreated={products.retry} />

            <AdminCounter label="Articles" value={products.data?.length} />
            <AdminCounter className="editor-sales" label="Ventes du jour" />
            <AdminCounter
                className="editor-copper-counter"
                label="Cours du cuivre"
                value={latest && Number(latest.value).toFixed(2).replace(".", ",")}
                delta={latest && copperDelta(latest.trend)}
            />

            <section className="admin-plate editor-products">
                <h2>Articles</h2>
                {update.error && <Message variant="error">{update.error}</Message>}
                <Loaded state={products}>
                    {(list) =>
                        list.length === 0 ? (
                            <Message variant="empty">Aucun article pour le moment.</Message>
                        ) : (
                            <>
                                <div className="editor-table" ref={fitRows}>
                                    <table>
                                        <caption className="visually-hidden">Vos articles</caption>
                                        <thead>
                                            <tr>
                                                <td />
                                                <th scope="col">Article</th>
                                                <th scope="col">Prix</th>
                                                <th scope="col">Stock</th>
                                                <th scope="col">Vues</th>
                                                <td />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {shown.map((product) =>
                                                editing === product.id ? (
                                                    <tr key={product.id}>
                                                        <td colSpan={6}>
                                                            <form
                                                                onSubmit={(event) =>
                                                                    save(event, product)
                                                                }
                                                            >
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
                                                                <Button type="submit">
                                                                    Enregistrer
                                                                </Button>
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
                                                                <img
                                                                    src={product.imageUrl}
                                                                    alt=""
                                                                />
                                                            </span>
                                                        </td>
                                                        <th scope="row">{product.name}</th>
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
                                                        <td>{product.viewCount}</td>
                                                        <td>
                                                            <Button
                                                                variant="secondary"
                                                                aria-label={`Modifier ${product.name}`}
                                                                onClick={() =>
                                                                    setEditing(product.id)
                                                                }
                                                            >
                                                                Modifier
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination
                                    noun="Articles"
                                    total={list.length}
                                    limit={pageSize}
                                    offset={current * pageSize}
                                    onChange={(offset) => setPage(offset / pageSize)}
                                />
                            </>
                        )
                    }
                </Loaded>
            </section>

            <section className="admin-plate editor-copper">
                <h2>Cours du cuivre</h2>
                <Loaded state={copper}>
                    {() =>
                        history.length > 0 ? (
                            <PriceChart
                                points={history.slice(-7).map((row) => ({
                                    id: row.id,
                                    price: row.value,
                                    createdAt: row.date,
                                }))}
                            />
                        ) : (
                            <Message variant="empty">Aucun cours publié pour le moment.</Message>
                        )
                    }
                </Loaded>
                <p className="editor-copper-period">7 derniers jours</p>
                <details className="admin-add editor-publish">
                    <summary>Publier un nouveau cours</summary>
                    <form onSubmit={submit}>
                        <Field
                            label="Nouveau cours (Cu)"
                            name="value"
                            type="number"
                            min="0.01"
                            step="0.01"
                            required
                        />
                        <Button type="submit">Publier</Button>
                    </form>
                </details>
                {publish.error && <Message variant="error">{publish.error}</Message>}
                <p className="editor-copper-note">
                    Les prix suivent le cours et la demande automatiquement.
                </p>
            </section>
        </section>
    );
}
