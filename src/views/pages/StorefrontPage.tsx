import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import Button from "../components/Button.tsx";
import CopperRateIndicator from "../components/CopperRateIndicator.tsx";
import Message from "../components/Message.tsx";
import ProductCard from "../components/ProductCard.tsx";
import type { Role } from "../components/sidebarItems.ts";
import {
    addToCart,
    categories,
    copperRate,
    products,
    toggleLike,
    type Product,
} from "../mocks/shop.ts";

const sorts: Record<string, { label: string; compare: (a: Product, b: Product) => number }> = {
    likes: { label: "Most liked", compare: (a, b) => b.like - a.like },
    price: {
        label: "Lowest price",
        compare: (a, b) => Number(a.unit_price) - Number(b.unit_price),
    },
    // L'API ne renvoie pas de date de création : l'identifiant le plus grand est le plus récent.
    newest: { label: "Newest", compare: (a, b) => b.id - a.id },
};

const currentCopperRate = 12;
const copperIngot = { name: "Copper ingot", priceLabel: "12 copper" };

export default function StorefrontPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    // Filtre et tri dans l'adresse : ils survivent au retour arrière et se partagent.
    const [params, setParams] = useSearchParams();
    const category = params.get("category");
    const sort = Object.hasOwn(sorts, params.get("sort") ?? "") ? params.get("sort")! : "likes";
    const [status, setStatus] = useState("");
    // Les likes sont écrits dans la donnée fictive : ce compteur ne sert qu'à réafficher.
    const [, setLikes] = useState(0);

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

    function add({ id, name }: Product) {
        setStatus(addToCart(id) ? `${name} added to your cart.` : `No more ${name} in stock.`);
    }

    function like(id: number) {
        toggleLike(id);
        setLikes((count) => count + 1);
    }

    return (
        <section className="storefront">
            <h1>Shop</h1>
            <p>
                {shown.length} {shown.length === 1 ? "item" : "items"} · prices follow the copper
                rate
            </p>
            <CopperRateIndicator rate={copperRate} />

            <div className="category-filters" role="group" aria-label="Category">
                {[null, ...categories.map((item) => item.name)].map((name) => (
                    <Button
                        key={name ?? "All"}
                        variant={category === name ? "primary" : "secondary"}
                        aria-pressed={category === name}
                        onClick={() => setParam("category", name)}
                    >
                        {name ?? "All"}
                    </Button>
                ))}
            </div>

            <label className="sort">
                Sort by{" "}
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
                <Message variant="empty">No items in this category.</Message>
            ) : (
                <ul className="product-list">
                    {shown.map((product) => (
                        <li key={product.id}>
                            <ProductCard
                                product={product}
                                connected={connected}
                                onAdd={() => add(product)}
                                onLike={() => like(product.id)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
