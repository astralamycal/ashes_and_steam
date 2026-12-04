import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import Button from "../components/Button.tsx";
import CheckoutSteps from "../components/CheckoutSteps.tsx";
import Message from "../components/Message.tsx";
import Modal from "../components/Modal.tsx";
import PasswordField from "../components/PasswordField.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { profile } from "../mocks/profile.ts";
import { checkout, getCart, promo } from "../mocks/shop.ts";
import { formatCopper, fromCents, toCents } from "../money.ts";

function Payment() {
    const navigate = useNavigate();
    const { items, subtotal, discount, total } = getCart();
    const balance = profile.wallet.toFixed(2);
    const remaining = toCents(balance) - toCents(total);
    const [simulating, setSimulating] = useState(false);
    const [error, setError] = useState<string>();
    const blocked = remaining < 0;

    function pay(event: FormEvent<HTMLFormElement>) {
        // Avant tout : le mot de passe ne doit jamais partir dans l'adresse.
        event.preventDefault();
        setError(undefined);
        setSimulating(true);
    }

    // Stripe ne fait que simuler l'étape de paiement : la commande est débitée en cuivre.
    function approve() {
        const order = checkout();
        if (!order) {
            setSimulating(false);
            return setError("The order could not be placed. Check your cart.");
        }

        // « replace » : revenir en arrière ne doit pas rouvrir un paiement déjà fait.
        navigate(`/orders/${order.id}/confirmed`, { replace: true });
    }

    function decline() {
        setSimulating(false);
        setError("Payment declined. Nothing was charged.");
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
                        <input type="radio" name="method" value="copper" defaultChecked /> Pay with
                        my copper
                    </label>
                </fieldset>

                {blocked ? (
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
            <Modal title="Stripe test mode" open={simulating} onClose={() => setSimulating(false)}>
                <p>Simulate the result of the payment. No real money is taken.</p>
                <Button onClick={approve}>Approve payment</Button>
                <Button variant="secondary" onClick={decline}>
                    Decline payment
                </Button>
            </Modal>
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
