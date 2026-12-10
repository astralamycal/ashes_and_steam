import { useEffect, useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import type { CategoryDto, CopperValueDto, ProductDto } from "../../shared/dto/index.ts";
import { addCartItem, cartErrorMessage } from "../cartApi.ts";
import Button from "../components/Button.tsx";
import CopperRateIndicator from "../components/CopperRateIndicator.tsx";
import Message from "../components/Message.tsx";
import PageNav from "../components/PageNav.tsx";
import ProductCard from "../components/ProductCard.tsx";
import type { Role } from "../components/sidebarItems.ts";
import SortMenu from "../components/SortMenu.tsx";
import Loading from "../components/Loading.tsx";
import { useLikes } from "../likes.ts";
import type { Category, CopperValue, Product } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import { fitCards } from "../cardGrid.ts";
import { useMediaQuery } from "../useMediaQuery.ts";
import "../assets/styles/store-nav.css";

const sorts: Record<string, { label: string; compare: (a: Product, b: Product) => number }> = {
    likes: { label: "les plus aimés", compare: (a, b) => b.likeCount - a.likeCount },
    price: {
        label: "prix croissant",
        compare: (a, b) => Number(a.unitPrice) - Number(b.unitPrice),
    },
    // L'API ne renvoie pas de date de création : l'identifiant le plus grand est le plus récent.
    newest: { label: "les plus récents", compare: (a, b) => b.id - a.id },
};

// Grand écran : deux rangées de quatre cartes avant la mesure de la place disponible.
// Mobile : toute la page défile, six rangées de deux cartes par page.
const pageSize = { wide: 8, narrow: 12 };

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
    const query = (params.get("q") ?? "").trim().toLowerCase();
    const sort = Object.hasOwn(sorts, params.get("sort") ?? "") ? params.get("sort")! : "likes";
    const [status, setStatus] = useState("");
    const likes = useLikes(setStatus);

    // Le compteur et l'état du j'aime suivent la dernière réponse du serveur.
    const current = products.map((product) => ({
        ...product,
        likeCount: likes.states[product.id]?.likes ?? product.likeCount,
        likedByMe: likes.states[product.id]?.liked ?? likedIds.includes(product.id),
    }));

    const matching = current
        .filter((product) => !category || product.category.name === category)
        .filter((product) => product.name.toLowerCase().includes(query))
        .sort(sorts[sort].compare);
    const defaultSize = useMediaQuery("(max-width: 767px)") ? pageSize.narrow : pageSize.wide;
    // Pas de défilement : on affiche autant d'articles que la place disponible en contient.
    const scrollRef = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<number>();
    const size = fit ?? defaultSize;
    const pages = Math.max(1, Math.ceil(matching.length / size));
    // Une adresse périmée (page trop grande ou illisible) retombe sur une page existante.
    const page = Math.min(Math.max(1, Math.trunc(Number(params.get("page"))) || 1), pages);
    const shown = matching.slice((page - 1) * size, page * size);

    const hasItems = matching.length > 0;
    useEffect(() => {
        const box = scrollRef.current;
        if (!box) return;
        const measure = () => {
            const list = box.firstElementChild;
            const card = list?.firstElementChild;
            if (!list || !(card instanceof HTMLElement)) return;
            // Mobile : la page défile normalement, le nombre d'articles par page est fixe.
            if (window.matchMedia("(max-width: 767px)").matches) {
                if (list instanceof HTMLElement) {
                    list.style.removeProperty("--columns");
                    list.style.removeProperty("--card-height");
                }
                setFit(undefined);
                return;
            }
            const style = getComputedStyle(list);
            const top = parseFloat(style.marginTop) || 0;
            // Grand écran : colonnes et hauteur de carte calculées pour remplir la zone.
            const fitted = fitCards({
                width: box.clientWidth,
                // 1 px de marge : les arrondis feraient apparaître l'ascenseur.
                height: box.clientHeight - top - 1,
                gapX: parseFloat(style.columnGap) || 0,
                gapY: parseFloat(style.rowGap) || 0,
            });
            if (fitted && list instanceof HTMLElement) {
                list.style.setProperty("--columns", String(fitted.columns));
                list.style.setProperty("--card-height", `${fitted.cardHeight}px`);
                setFit(fitted.columns * fitted.rows);
                return;
            }
            if (list instanceof HTMLElement) {
                list.style.removeProperty("--columns");
                list.style.removeProperty("--card-height");
            }
            const columns = style.gridTemplateColumns.split(" ").length;
            const gap = parseFloat(style.rowGap) || 0;
            const rows = Math.floor((box.clientHeight - top + gap) / (card.offsetHeight + gap));
            // Une rangée au minimum : sur un écran très bas, la liste défile en dernier recours.
            setFit(columns * Math.max(1, rows));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        // La hauteur d'une carte peut changer sans que la zone bouge (police, image chargée).
        if (box.firstElementChild) observer.observe(box.firstElementChild);
        return () => observer.disconnect();
    }, [hasItems]);

    function setParam(name: string, value: string | null) {
        setParams(
            (current) => {
                if (value) current.set(name, value);
                else current.delete(name);
                // Un autre filtre ou tri ramène à la première page.
                if (name !== "page") current.delete("page");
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
                {matching.length} {matching.length === 1 ? "article" : "articles"} · les prix
                suivent le cours du cuivre
            </p>
            {copper && <CopperRateIndicator {...copper} />}

            <div className="storefront-controls">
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

                <SortMenu
                    label="Trier"
                    options={Object.entries(sorts).map(([value, { label }]) => ({ value, label }))}
                    value={sort}
                    onChange={(value) => setParam("sort", value)}
                />
            </div>

            {/* Toujours présent, pour que le lecteur d'écran annonce l'ajout. */}
            <p role="status">{status}</p>

            <PageNav
                page={page}
                pages={pages}
                onChange={(next) => setParam("page", next === 1 ? null : String(next))}
            />

            {shown.length === 0 ? (
                <Message variant="empty">
                    {query
                        ? "Aucun article ne correspond à votre recherche."
                        : category
                          ? "Aucun article dans cette catégorie."
                          : "Aucun article en vente pour le moment."}
                </Message>
            ) : (
                <div className="product-scroll" ref={scrollRef}>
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
                </div>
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
                <Loading label="Chargement des articles…" />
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
