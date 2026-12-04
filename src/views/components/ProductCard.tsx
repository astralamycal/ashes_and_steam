import { Link } from "react-router";
import type { Product } from "../mocks/shop.ts";
import { formatCopper } from "../money.ts";
import Button from "./Button.tsx";
import Card from "./Card.tsx";

type ProductCardProps = {
    product: Product;
    connected: boolean;
    onAdd: () => void;
    onLike: () => void;
};

export function badge({ stock, like }: Product) {
    if (stock === 0) return "Sold out";
    if (stock <= 5) return "Low stock";
    return like >= 100 ? "Popular" : null;
}

export function Trend({ value }: { value: number }) {
    const [direction, arrow, sign] =
        value > 0 ? ["up", "▲", "+"] : value < 0 ? ["down", "▼", "−"] : ["flat", "=", ""];

    return (
        <p className={`trend trend-${direction}`}>
            <span role="img" aria-label={`Price ${direction} over 24 hours:`}>
                {arrow}
            </span>{" "}
            {sign}
            {Math.abs(value).toFixed(1)}%
        </p>
    );
}

export default function ProductCard({ product, connected, onAdd, onLike }: ProductCardProps) {
    const { name, category, unit_price, stock, image_url, like, likedByMe } = product;
    const label = badge(product);

    return (
        <Card
            title={<Link to={`/products/${product.id}`}>{name}</Link>}
            // Image décorative : le nom du produit suit dans le titre.
            image={{ src: image_url, alt: "" }}
            actions={
                connected ? (
                    <>
                        <Button
                            variant="secondary"
                            aria-pressed={likedByMe}
                            aria-label={`Like ${name}, ${like} likes`}
                            onClick={onLike}
                        >
                            ♥ {like}
                        </Button>
                        <Button
                            aria-label={`Add ${name} to cart`}
                            disabled={stock === 0}
                            onClick={onAdd}
                        >
                            {stock === 0 ? "Sold out" : "Add"}
                        </Button>
                    </>
                ) : (
                    <>
                        <span>♥ {like} likes</span>
                        <Link to="/login">Log in to buy</Link>
                    </>
                )
            }
        >
            {label && <p className="product-badge">{label}</p>}
            <p className="product-category">{category.name}</p>
            <p className="product-price">{formatCopper(unit_price)}</p>
            <Trend value={product.trend} />
        </Card>
    );
}
