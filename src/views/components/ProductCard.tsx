import { Link } from "react-router";
import { formatCopper, formatPercent } from "../money.ts";
import type { Product } from "../shopTypes.ts";
import Button from "./Button.tsx";
import Card from "./Card.tsx";
import "../assets/styles/store.css";

type ProductCardProps = {
    product: Product;
    connected: boolean;
    // Absents tant que le like et le panier ne sont pas branchés sur l'API.
    onAdd?: () => void;
    onLike?: () => void;
};

export function badge({ stock, like }: Pick<Product, "stock" | "like">) {
    if (stock === 0) return "Rupture";
    if (stock <= 5) return "Stock bas";
    return like >= 100 ? "Populaire" : null;
}

export function Trend({ value }: { value: number }) {
    const [direction, arrow, label] =
        value > 0
            ? ["up", "▲", "en hausse"]
            : value < 0
              ? ["down", "▼", "en baisse"]
              : ["flat", "=", "stable"];

    return (
        <p className={`trend trend-${direction}`}>
            <span role="img" aria-label={`Prix ${label} sur 24 h :`}>
                {arrow}
            </span>{" "}
            {formatPercent(value)}
        </p>
    );
}

export default function ProductCard({ product, connected, onAdd, onLike }: ProductCardProps) {
    const { name, category, unit_price, stock, image_url, like, likedByMe, trend } = product;
    const label = badge(product);
    const likes = `♥ ${like} j'aime`;

    return (
        <Card
            title={<Link to={`/products/${product.id}`}>{name}</Link>}
            // Image décorative : le nom du produit suit dans le titre.
            image={{ src: image_url, alt: "" }}
            actions={
                connected ? (
                    <>
                        {onLike ? (
                            <Button
                                variant="secondary"
                                aria-pressed={likedByMe}
                                aria-label={`J'aime ${name}, ${like} j'aime`}
                                onClick={onLike}
                            >
                                ♥ {like}
                            </Button>
                        ) : (
                            <span>{likes}</span>
                        )}
                        {onAdd && (
                            <Button
                                aria-label={`Ajouter ${name} au panier`}
                                disabled={stock === 0}
                                onClick={onAdd}
                            >
                                {stock === 0 ? "Rupture" : "Ajouter"}
                            </Button>
                        )}
                    </>
                ) : (
                    <>
                        <span>{likes}</span>
                        <Link to="/login">Connectez-vous pour acheter</Link>
                    </>
                )
            }
        >
            {label && <p className="product-badge">{label}</p>}
            <p className="product-category">{category.name}</p>
            <p className="product-price">{formatCopper(unit_price)}</p>
            {trend !== undefined && <Trend value={trend} />}
        </Card>
    );
}
