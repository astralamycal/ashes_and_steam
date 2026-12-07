import { useRef, useState, type FormEvent } from "react";
import { Link, useOutletContext } from "react-router";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Message from "../components/Message.tsx";
import QuantityInput from "../components/QuantityInput.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { profile } from "../mocks/profile.ts";
import {
    applyPromo,
    getCart,
    promo,
    removeFromCart,
    updateQuantity,
    type CartLine,
} from "../mocks/shop.ts";
import { formatCopper, fromCents, toCents } from "../money.ts";

type LineProps = { line: CartLine; onChange: () => void; onRemove: () => void };

function Line({ line, onChange, onRemove }: LineProps) {
    const { productId, name, category, unitPrice, quantity, stock, subtotal } = line;
    const [draft, setDraft] = useState(String(quantity));

    function change(value: string) {
        setDraft(value);
        // Une saisie invalide reste affichée avec son erreur ; le total garde la dernière valide.
        if (updateQuantity(productId, Number(value))) onChange();
    }

    return (
        <tr>
            <th scope="row">
                <Link to={`/products/${productId}`}>{name}</Link>
                <p>{category.name}</p>
            </th>
            <td>{formatCopper(unitPrice)}</td>
            <td>
                <QuantityInput
                    label={`Quantité de ${name}`}
                    value={draft}
                    max={stock}
                    error={Number(draft) === quantity ? undefined : `Between 1 and ${stock}.`}
                    onChange={change}
                />
            </td>
            <td>{formatCopper(subtotal)}</td>
            <td>
                <Button variant="secondary" aria-label={`Remove ${name}`} onClick={onRemove}>
                    Remove
                </Button>
            </td>
        </tr>
    );
}

function PromoForm({ onChange }: { onChange: () => void }) {
    const [error, setError] = useState<string>();

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const applied = applyPromo(String(new FormData(form).get("code")));
        setError(applied ? undefined : "Promo code is invalid or expired.");
        // Le focus sur le champ fait lire son erreur au lecteur d'écran.
        if (!applied) form.querySelector("input")?.focus();
        if (applied) onChange();
    }

    return (
        <>
            <form className="promo-form" onSubmit={submit} noValidate>
                <Field label="Promo code" name="code" autoComplete="off" error={error} />
                <Button type="submit" variant="secondary">
                    Apply
                </Button>
            </form>
            {/* Toujours présent, pour que le lecteur d'écran annonce le code appliqué. */}
            <p role="status">
                {promo.applied &&
                    `${promo.applied.code} applied: −${formatCopper(promo.applied.discount)}.`}
            </p>
            {promo.applied && (
                <Button
                    variant="secondary"
                    onClick={() => {
                        promo.applied = null;
                        onChange();
                    }}
                >
                    Remove code
                </Button>
            )}
        </>
    );
}

function Summary({ onChange }: { onChange: () => void }) {
    const { subtotal, discount, total } = getCart();
    const remaining = toCents(profile.wallet.toFixed(2)) - toCents(total);

    return (
        <section className="cart-summary">
            <h2>Summary</h2>
            <PromoForm onChange={onChange} />
            <dl>
                <dt>Subtotal</dt>
                <dd>{formatCopper(subtotal)}</dd>
                <dt>Discount</dt>
                <dd>−{formatCopper(discount)}</dd>
                <dt>Total</dt>
                <dd className="cart-total">{formatCopper(total)}</dd>
                <dt>Current balance</dt>
                <dd>{formatCopper(profile.wallet.toFixed(2))}</dd>
                <dt>Balance after purchase</dt>
                <dd>{remaining < 0 ? "—" : formatCopper(fromCents(remaining))}</dd>
            </dl>
            {remaining < 0 ? (
                <>
                    <Message variant="error">
                        Insufficient balance: {formatCopper(fromCents(-remaining))} missing.
                    </Message>
                    <Button disabled>Proceed to payment</Button>
                </>
            ) : (
                <Link className="button button-primary" to="/checkout">
                    Proceed to payment
                </Link>
            )}
        </section>
    );
}

export default function CartPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    // Le panier vit dans la donnée fictive : ce compteur ne sert qu'à réafficher.
    const [, setVersion] = useState(0);
    const [status, setStatus] = useState("");
    const title = useRef<HTMLHeadingElement>(null);
    const refresh = () => setVersion((version) => version + 1);

    if (!connected) {
        return (
            <section className="cart">
                <h1>My cart</h1>
                <p>
                    <Link to="/login">Log in to see your cart</Link>
                </p>
            </section>
        );
    }

    const { items } = getCart();

    function remove({ productId, name }: CartLine) {
        removeFromCart(productId);
        setStatus(`${name} removed from your cart.`);
        // La ligne disparaît avec son bouton : le focus revient en haut de la page.
        title.current?.focus();
        refresh();
    }

    return (
        <section className="cart">
            <h1 ref={title} tabIndex={-1}>
                My cart
            </h1>
            <p role="status">{status}</p>
            {items.length === 0 ? (
                <>
                    <Message variant="empty">Your cart is gathering dust.</Message>
                    <p>
                        <Link to="/">Go to the shop</Link>
                    </p>
                </>
            ) : (
                <>
                    <p>
                        {items.length} {items.length === 1 ? "item" : "items"} · prices are fixed at
                        payment
                    </p>
                    <table className="cart-table">
                        <thead>
                            <tr>
                                <th scope="col">Item</th>
                                <th scope="col">Price</th>
                                <th scope="col">Quantity</th>
                                <th scope="col">Subtotal</th>
                                <th scope="col">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((line) => (
                                <Line
                                    key={line.productId}
                                    line={line}
                                    onChange={refresh}
                                    onRemove={() => remove(line)}
                                />
                            ))}
                        </tbody>
                    </table>
                    <p>
                        <Link to="/">Continue shopping</Link>
                    </p>
                    <Summary onChange={refresh} />
                </>
            )}
        </section>
    );
}
