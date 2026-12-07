import { useOutletContext, useSearchParams } from "react-router";
import Button from "../components/Button.tsx";
import CopperRateIndicator from "../components/CopperRateIndicator.tsx";
import Message from "../components/Message.tsx";
import ProductCard from "../components/ProductCard.tsx";
import type { Role } from "../components/sidebarItems.ts";
import type { Category, CopperValue, Product } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";

const sorts: Record<string, { label: string; compare: (a: Product, b: Product) => number }> = {
    likes: { label: "Les plus aimés", compare: (a, b) => b.like - a.like },
    price: {
        label: "Prix croissant",
        compare: (a, b) => Number(a.unit_price) - Number(b.unit_price),
    },
    // L'API ne renvoie pas de date de création : l'identifiant le plus grand est le plus récent.
    newest: { label: "Les plus récents", compare: (a, b) => b.id - a.id },
};

type StorefrontProps = {
    products: Product[];
    categories: Category[];
    copper?: CopperValue;
    connected: boolean;
};

export function Storefront({ products, categories, copper, connected }: StorefrontProps) {
    // Filtre et tri dans l'adresse : ils survivent au retour arrière et se partagent.
    const [params, setParams] = useSearchParams();
    const category = params.get("category");
    const sort = Object.hasOwn(sorts, params.get("sort") ?? "") ? params.get("sort")! : "likes";

    const shown = products
        .filter((product) => !category || product.category.name === category)
        .sort(sorts[sort].compare);

    function setParam(name: string, value: string | null) {
        setParams(
            (current) => {
                if (value) current.set(name, value);
                else current.delete(name);
                return current;
            },
            { replace: true },
        );
    }

    return (
        <>
            <p>
                {shown.length} {shown.length === 1 ? "article" : "articles"} · les prix suivent le
                cours du cuivre
            </p>
            {copper && <CopperRateIndicator {...copper} />}

            <div className="category-filters" role="group" aria-label="Catégorie">
                {[null, ...categories.map((item) => item.name)].map((name) => (
                    <Button
                        key={name ?? "Tous"}
                        variant={category === name ? "primary" : "secondary"}
                        aria-pressed={category === name}
                        onClick={() => setParam("category", name)}
                    >
                        {name ?? "Tous"}
                    </Button>
                ))}
            </div>

            <label className="sort">
                Trier par{" "}
                <select value={sort} onChange={(event) => setParam("sort", event.target.value)}>
                    {Object.entries(sorts).map(([value, { label }]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>

            {shown.length === 0 ? (
                <Message variant="empty">
                    {category
                        ? "Aucun article dans cette catégorie."
                        : "Aucun article en vente pour le moment."}
                </Message>
            ) : (
                <ul className="product-list">
                    {shown.map((product) => (
                        <li key={product.id}>
                            <ProductCard product={product} connected={connected} />
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

export default function StorefrontPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const products = useApi<Product[]>("/products");
    // Sans catégories ni cours, la boutique reste utilisable.
    const categories = useApi<Category[]>("/categories");
    const copper = useApi<CopperValue>("/copper-values/latest");

    return (
        <section className="storefront">
            <h1>Comptoir</h1>
            {products.loading ? (
                <p role="status">Chargement des articles…</p>
            ) : products.data ? (
                <Storefront
                    products={products.data}
                    categories={categories.data ?? []}
                    copper={copper.data}
                    connected={connected}
                />
            ) : (
                <Message variant="error">
                    Impossible de charger les articles.{" "}
                    <Button variant="secondary" onClick={products.retry}>
                        Réessayer
                    </Button>
                </Message>
            )}
        </section>
    );
}
