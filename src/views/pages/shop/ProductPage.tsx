import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import type { ProductDto, ProductPriceHistoryDto } from "../../../shared/dto/index.ts";
import Button from "../../components/ui/Button.tsx";
import { LikeIcon } from "../../components/ui/Icons.tsx";
import Message from "../../components/ui/Message.tsx";
import PriceChart from "../../components/shop/PriceChart.tsx";
import { badge, ProductBadge, Trend } from "../../components/shop/ProductCard.tsx";
import QuantityInput from "../../components/ui/QuantityInput.tsx";
import Loading from "../../components/ui/Loading.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { addCartItem, cartErrorMessage } from "../../api/cartApi.ts";
import { useLikes } from "../../api/likes.ts";
import { formatCopper, lineTotal } from "../../utils/money.ts";
import { lastWeek, priceTrend, type PricePoint } from "../../utils/priceHistory.ts";
import type { Product } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import ErrorPage from "../ErrorPage.tsx";
import "../../assets/styles/product.css";
import "../../assets/styles/product-compact.css";

// « like » : le bouton J'aime, rangé sur la ligne quantité / panier comme sur la maquette.
function Purchase({ product, like }: { product: Product; like: ReactNode }) {
    const [quantity, setQuantity] = useState("1");
    const [status, setStatus] = useState("");
    const [sending, setSending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const count = Number(quantity);
        setSending(true);
        try {
            await addCartItem(product.id, count);
            setStatus(`${count} × ${product.name} ajouté${count > 1 ? "s" : ""} à votre panier.`);
            setQuantity("1");
        } catch (error) {
            setStatus(cartErrorMessage(error));
        } finally {
            setSending(false);
        }
    }

    return (
        <>
            {product.stock > 0 ? (
                <form className="purchase-form" onSubmit={submit}>
                    <QuantityInput
                        label="Quantité"
                        value={quantity}
                        max={product.stock}
                        onChange={setQuantity}
                    />
                    <Button type="submit" disabled={sending}>
                        Ajouter au panier
                    </Button>
                    {like}
                    <p>
                        Sous-total : {formatCopper(lineTotal(product.unitPrice, Number(quantity)))}
                    </p>
                </form>
            ) : (
                <div className="purchase-form">
                    <Button disabled>Ajouter au panier</Button>
                    {like}
                    <p>Article épuisé.</p>
                </div>
            )}
            {/* Toujours présent, pour que le lecteur d'écran annonce l'ajout. */}
            <p role="status">{status}</p>
        </>
    );
}

type ProductDetailProps = {
    product: Product;
    history?: PricePoint[];
    connected: boolean;
    // Le compte connecté a-t-il déjà aimé cet article ?
    liked?: boolean;
};

export function ProductDetail({ product, history, connected, liked = false }: ProductDetailProps) {
    const { name, category, description, unitPrice, stock, imageUrl, viewCount } = product;
    const [likeStatus, setLikeStatus] = useState("");
    const likes = useLikes(setLikeStatus);
    // Le compteur et l'état du j'aime suivent la dernière réponse du serveur.
    const like = likes.states[product.id]?.likes ?? product.likeCount;
    const likedNow = likes.states[product.id]?.liked ?? liked;
    const label = badge(product);
    // La tendance ne vient pas de l'API : on la déduit de l'historique des prix.
    const trend = product.trend ?? (history && priceTrend(history, unitPrice));
    const week = history && lastWeek(history);

    return (
        <article className="product">
            <nav aria-label="Fil d'Ariane">
                <ol className="breadcrumb">
                    <li>
                        <Link to="/">Comptoir</Link>
                    </li>
                    <li>
                        <Link to={`/?category=${encodeURIComponent(category.name)}`}>
                            {category.name}
                        </Link>
                    </li>
                    <li aria-current="page">{name}</li>
                </ol>
            </nav>
            <h1>{name}</h1>
            <div className="product-gallery">
                <img className="product-image" src={imageUrl} alt={name} />
                {/* L'API ne renvoie qu'une image : une seule miniature, la même, décorative. */}
                <ul className="product-thumbs" aria-hidden="true">
                    <li>
                        <img src={imageUrl} alt="" />
                    </li>
                </ul>
            </div>
            {label && <ProductBadge label={label} />}
            <div className="purchase-plate">
                <p className="product-category">{category.name}</p>
                <p className="product-price">{formatCopper(unitPrice)}</p>
                {trend !== undefined && <Trend value={trend} period />}
                <p className="product-stats">
                    {like} j'aime · {viewCount} {viewCount > 1 ? "vues" : "vue"} · {stock} en stock
                </p>
                <p className="product-description">{description}</p>
                {connected ? (
                    <>
                        {/* La clé remet la quantité et le message à zéro d'un article à l'autre. */}
                        <Purchase
                            key={product.id}
                            product={product}
                            like={
                                <Button
                                    variant="secondary"
                                    aria-pressed={likedNow}
                                    onClick={() => likes.toggle(product.id, likedNow)}
                                >
                                    <LikeIcon /> J'aime
                                </Button>
                            }
                        />
                        <p role="status">{likeStatus}</p>
                    </>
                ) : (
                    <p>
                        <Link to="/login">
                            Connectez-vous pour ajouter cet article à votre panier
                        </Link>
                    </p>
                )}
            </div>
            {week && week.length > 0 && <PriceChart points={week} />}
        </article>
    );
}

export default function ProductPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { id } = useParams();
    const product = useApi<ProductDto>(`/products/${id}`);
    // Sans historique, la fiche s'affiche quand même, sans courbe ni tendance.
    const history = useApi<ProductPriceHistoryDto[]>(`/products/${id}/prices`);
    // Réservée aux comptes connectés : un invité recevrait une erreur 401.
    const liked = useApi<ProductDto[]>(connected ? "/products/liked" : null);

    if (product.loading) return <Loading label="Chargement de l'article…" />;
    // 400 : identifiant qui n'est pas un nombre.
    if (product.error?.status === 404 || product.error?.status === 400) return <ErrorPage />;
    if (!product.data) {
        return (
            <Message variant="error">
                Impossible de charger l'article.{" "}
                <Button variant="secondary" onClick={product.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    }

    return (
        <ProductDetail
            product={product.data}
            history={history.data}
            connected={connected}
            liked={liked.data?.some((item) => item.id === product.data?.id)}
        />
    );
}
