import { useState, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import Button from "../components/Button.tsx";
import PriceChart from "../components/PriceChart.tsx";
import { badge, Trend } from "../components/ProductCard.tsx";
import QuantityInput from "../components/QuantityInput.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { profile } from "../mocks/profile.ts";
import {
    addToCart,
    cartLines,
    priceHistory,
    products,
    toggleLike,
    type Product,
} from "../mocks/shop.ts";
import { formatCopper, lineTotal } from "../money.ts";
import ErrorPage from "./ErrorPage.tsx";

function Purchase({ product, onLike }: { product: Product; onLike: () => void }) {
    const [quantity, setQuantity] = useState("1");
    const [status, setStatus] = useState("");

    const inCart = cartLines.find((line) => line.productId === product.id)?.quantity ?? 0;
    const available = product.stock - inCart;

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const count = Number(quantity);
        if (!addToCart(product.id, count)) return setStatus("Not enough stock.");

        setStatus(`${count} × ${product.name} added to your cart.`);
        setQuantity("1");
    }

    return (
        <>
            {available > 0 ? (
                <form className="purchase-form" onSubmit={submit}>
                    <QuantityInput
                        label="Quantity"
                        value={quantity}
                        max={available}
                        onChange={setQuantity}
                    />
                    <Button type="submit">Add to cart</Button>
                    <p>
                        Subtotal: {formatCopper(lineTotal(product.unit_price, Number(quantity)))} ·
                        balance {formatCopper(profile.wallet.toFixed(2))}
                    </p>
                </form>
            ) : (
                <p>
                    {product.stock === 0
                        ? "Sold out."
                        : "All the available stock is already in your cart."}
                </p>
            )}
            <Button variant="secondary" aria-pressed={product.likedByMe} onClick={onLike}>
                ♥ Like ({product.like})
            </Button>
            {/* Toujours présent, pour que le lecteur d'écran annonce l'ajout. */}
            <p role="status">{status}</p>
        </>
    );
}

export default function ProductPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { id } = useParams();
    // Le like est écrit dans la donnée fictive : ce compteur ne sert qu'à réafficher.
    const [, setLikes] = useState(0);
    const product = products.find((item) => String(item.id) === id);

    if (!product) return <ErrorPage />;

    const { name, category, description, unit_price, stock, image_url, like, vue } = product;
    const label = badge(product);

    function likeProduct() {
        toggleLike(Number(id));
        setLikes((count) => count + 1);
    }

    return (
        <article className="product">
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb">
                    <li>
                        <Link to="/">Shop</Link>
                    </li>
                    <li>
                        <Link to={`/?category=${category.name}`}>{category.name}</Link>
                    </li>
                    <li aria-current="page">{name}</li>
                </ol>
            </nav>
            <h1>{name}</h1>
            <img className="product-image" src={image_url} alt={name} />
            {label && <p className="product-badge">{label}</p>}
            <p className="product-price">{formatCopper(unit_price)}</p>
            <Trend value={product.trend} />
            <p>
                {like} likes · {vue} views · {stock} in stock
            </p>
            <p>{description}</p>
            {connected ? (
                // La clé remet la quantité et le message à zéro d'un article à l'autre.
                <Purchase key={product.id} product={product} onLike={likeProduct} />
            ) : (
                <p>
                    <Link to="/login">Log in to add this item to your cart</Link>
                </p>
            )}
            <PriceChart points={priceHistory(product)} />
        </article>
    );
}
