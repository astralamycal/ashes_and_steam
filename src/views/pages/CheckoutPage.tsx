import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import Button from "../components/Button.tsx";
import CheckoutSteps from "../components/CheckoutSteps.tsx";
import Message from "../components/Message.tsx";
import PasswordField from "../components/PasswordField.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { profile, type Order } from "../mocks/profile.ts";
import { checkout, getCart, promo } from "../mocks/shop.ts";
import { formatCopper, fromCents, toCents } from "../money.ts";

function Payment() {
    const navigate = useNavigate();
    const { items, subtotal, discount, total } = getCart();
    const balance = profile.wallet.toFixed(2);
    const remaining = toCents(balance) - toCents(total);
    const [method, setMethod] = useState<Order["paymentMethod"]>(remaining < 0 ? "card" : "copper");
    const [error, setError] = useState<string>();
    const blocked = method === "copper" && remaining < 0;

    function pay(event: FormEvent<HTMLFormElement>) {
        // Avant tout : le mot de passe ne doit jamais partir dans l'adresse.
        event.preventDefault();
        const order = checkout(method);
        if (!order) return setError("The order could not be placed. Check your cart.");

        // « replace » : revenir en arrière ne doit pas rouvrir un paiement déjà fait.
        navigate(`/orders/${order.id}/confirmed`, { replace: true });
    }

    return (
        <>
            <section className="order-summary">
                <h2>Your order</h2>
                <ul>
                    {items.map((item) => (
                        <li key={item.productId}>
                            {item.name} · {item.quantity} × {formatCopper(item.unitPrice)} ={" "}
                            {formatCopper(item.subtotal)}
                        </li>
                    ))}
                </ul>
                <dl>
                    <dt>Subtotal</dt>
                    <dd>{formatCopper(subtotal)}</dd>
                    <dt>Discount{promo.applied && ` (${promo.applied.code})`}</dt>
                    <dd>−{formatCopper(discount)}</dd>
                    <dt>Total</dt>
                    <dd className="cart-total">{formatCopper(total)}</dd>
                </dl>
                <p>Prices are fixed until the payment is confirmed.</p>
            </section>

            <form className="payment-form" onSubmit={pay}>
                <fieldset>
                    <legend>Payment method</legend>
                    <label>
                        <input
                            type="radio"
                            name="method"
                            checked={method === "copper"}
                            onChange={() => setMethod("copper")}
                        />{" "}
                        Pay with my copper
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="method"
                            checked={method === "card"}
                            onChange={() => setMethod("card")}
                        />{" "}
                        Bank card (Stripe test mode)
                    </label>
                </fieldset>

                {method === "card" ? (
                    <p>You will enter your card on Stripe’s secure page. No real money is taken.</p>
                ) : blocked ? (
                    <Message variant="error">
                        Insufficient balance: {formatCopper(fromCents(-remaining))} missing.
                    </Message>
                ) : (
                    <>
                        <p>
                            Balance: {formatCopper(balance)} → {formatCopper(fromCents(remaining))}{" "}
                            after the purchase
                        </p>
                        <PasswordField
                            label="Confirm with your password"
                            name="password"
                            autoComplete="current-password"
                            required
                        />
                    </>
                )}

                {error && <Message variant="error">{error}</Message>}
                <Button type="submit" disabled={blocked}>
                    Pay {formatCopper(total)}
                </Button>
            </form>
            <p>
                <Link to="/cart">Back to the cart</Link>
            </p>
        </>
    );
}

export default function CheckoutPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const empty = getCart().items.length === 0;

    return (
        <section className="checkout">
            <h1>Payment</h1>
            {!connected ? (
                <p>
                    <Link to="/login">Log in to pay</Link>
                </p>
            ) : empty ? (
                <>
                    <Message variant="empty">There is nothing to pay for.</Message>
                    <p>
                        <Link to="/">Go to the shop</Link>
                    </p>
                </>
            ) : (
                <>
                    <CheckoutSteps current={2} />
                    <Payment />
                </>
            )}
        </section>
    );
}
