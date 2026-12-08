import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import type { CategoryDto, CopperValueDto, ProductDto } from "../../shared/dto/index.ts";
import { addCartItem, cartErrorMessage } from "../cartApi.ts";
import Button from "../components/Button.tsx";
import CopperRateIndicator from "../components/CopperRateIndicator.tsx";
import Message from "../components/Message.tsx";
import ProductCard from "../components/ProductCard.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { useLikes } from "../likes.ts";
import type { Category, CopperValue, Product } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";

const sorts: Record<string, { label: string; compare: (a: Product, b: Product) => number }> = {
    likes: { label: "Les plus aimés", compare: (a, b) => b.likeCount - a.likeCount },
    price: {
        label: "Prix croissant",
        compare: (a, b) => Number(a.unitPrice) - Number(b.unitPrice),
    },
    // L'API ne renvoie pas de date de création : l'identifiant le plus grand est le plus récent.
    newest: { label: "Les plus récents", compare: (a, b) => b.id - a.id },
};

type StorefrontProps = {
    products: Product[];
    categories: Category[];
    copper?: CopperValue;
    connected: boolean;
    // Identifiants des articles aimés par le compte connecté.
    likedIds?: number[];
};

export function Storefront({
    products,
    categories,
    copper,
    connected,
    likedIds = [],
}: StorefrontProps) {
    // Filtre et tri dans l'adresse : ils survivent au retour arrière et se partagent.
    const [params, setParams] = useSearchParams();
    const category = params.get("category");
    const sort = Object.hasOwn(sorts, params.get("sort") ?? "") ? params.get("sort")! : "likes";
    const [status, setStatus] = useState("");
    const likes = useLikes(setStatus);

    // Le compteur et l'état du j'aime suivent la dernière réponse du serveur.
    const current = products.map((product) => ({
        ...product,
        likeCount: likes.states[product.id]?.likes ?? product.likeCount,
        likedByMe: likes.states[product.id]?.liked ?? likedIds.includes(product.id),
    }));

    const shown = current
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

    async function add({ id, name }: Product) {
        try {
            await addCartItem(id, 1);
            setStatus(`${name} ajouté à votre panier.`);
        } catch (error) {
            setStatus(cartErrorMessage(error));
        }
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

            {/* Toujours présent, pour que le lecteur d'écran annonce l'ajout. */}
            <p role="status">{status}</p>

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
                            <ProductCard
                                product={product}
                                connected={connected}
                                onAdd={() => add(product)}
                                onLike={() => likes.toggle(product.id, product.likedByMe)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

export default function StorefrontPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const products = useApi<ProductDto[]>("/products");
    // Sans catégories ni cours, la boutique reste utilisable.
    const categories = useApi<CategoryDto[]>("/categories");
    const copper = useApi<CopperValueDto>("/copper-values/latest");
    // Réservée aux comptes connectés : un invité recevrait une erreur 401.
    const liked = useApi<ProductDto[]>(connected ? "/products/liked" : null);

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
                    likedIds={liked.data?.map((product) => product.id)}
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
