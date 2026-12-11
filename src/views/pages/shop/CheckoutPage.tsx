import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useOutletContext, useSearchParams } from "react-router";
import type { CartDto, MeProfileDto, ValidatedPromoCodeDto } from "../../../shared/dto/index.ts";
import { api } from "../../api/api.ts";
import { purchaseErrorMessage } from "../../api/cartApi.ts";
import Button from "../../components/ui/Button.tsx";
import CheckoutSteps from "../../components/shop/CheckoutSteps.tsx";
import Message from "../../components/ui/Message.tsx";
import Loading from "../../components/ui/Loading.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { discountOf, formatCopper, fromCents, toCents } from "../../utils/money.ts";
import type { Cart, Promo } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import "../../assets/styles/checkout.css";

type PaymentProps = {
    cart: Cart;
    promo?: Promo;
    // Absent tant que l'API ne renvoie pas le solde.
    wallet?: string;
    error?: string;
    paying: boolean;
    onPay: () => void;
};

type StripeCheckoutSessionDto = {
    transactionId: number;
    sessionId: string;
    url: string | null;
};

export function Payment({ cart, promo, wallet, error, paying, onPay }: PaymentProps) {
    const { items } = cart;
    const discount = discountOf(cart.total, promo);
    const total = fromCents(toCents(cart.total) - toCents(discount));
    const remaining = wallet === undefined ? undefined : toCents(wallet) - toCents(total);
    const missing = remaining !== undefined && remaining < 0 ? -remaining : 0;
    const blocked = missing > 0;
    const payButton = useRef<HTMLButtonElement>(null);

    // Le dialogue se ferme et le bouton se réactive : le focus y revient pour lire l'erreur.
    useEffect(() => {
        if (error) payButton.current?.focus();
    }, [error]);

    function pay(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onPay();
    }

    return (
        <>
            <section className="order-summary">
                <h2>Votre commande</h2>
                <ul>
                    {items.map((item) => (
                        <li key={item.productId}>
                            {item.name} · {item.quantity} × {formatCopper(item.unitPrice)} ={" "}
                            {formatCopper(item.subtotal)}
                        </li>
                    ))}
                </ul>
                <dl>
                    <dt>Sous-total</dt>
                    <dd>{formatCopper(cart.total)}</dd>
                    <dt>Réduction{promo && ` (${promo.code})`}</dt>
                    <dd className="cart-discount">−{formatCopper(discount)}</dd>
                    <dt>Total</dt>
                    <dd className="cart-total">{formatCopper(total)}</dd>
                </dl>
                <p>Les prix sont figés jusqu'à la confirmation du paiement.</p>
            </section>

            <form className="payment-form" onSubmit={pay}>
                <fieldset>
                    <legend>Moyen de paiement</legend>
                    <label>
                        <input type="radio" name="method" value="stripe" defaultChecked /> Payer par
                        carte avec Stripe
                    </label>
                </fieldset>

                {blocked ? (
                    <Message variant="error">
                        Solde insuffisant : il manque {formatCopper(fromCents(missing))}.
                    </Message>
                ) : (
                    remaining !== undefined &&
                    wallet !== undefined && (
                        <p>
                            Solde : {formatCopper(wallet)} → {formatCopper(fromCents(remaining))}{" "}
                            après l'achat
                        </p>
                    )
                )}

                {error && <Message variant="error">{error}</Message>}
                <Button ref={payButton} type="submit" disabled={blocked || paying}>
                    {paying ? "Redirection vers Stripe…" : `Payer ${formatCopper(total)}`}
                </Button>
            </form>
            <p>
                Vous serez redirigé vers Stripe pour régler par carte. Après confirmation, le même
                montant sera également débité de votre solde en cuivre.
            </p>
            <p>
                <Link to="/cart">Retour au panier</Link>
            </p>
        </>
    );
}

export default function CheckoutPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    // Le code promo validé au panier : le serveur le revalide au paiement.
    const promo = (useLocation().state as { promo?: ValidatedPromoCodeDto } | null)?.promo;
    const [searchParams] = useSearchParams();
    const cart = useApi<CartDto>(connected ? "/cart" : null);
    const me = useApi<MeProfileDto>(connected ? "/me" : null);
    const [error, setError] = useState<string>();
    const [paying, setPaying] = useState(false);
    const title = useRef<HTMLHeadingElement>(null);

    // Après une navigation, le focus arrive sur le titre plutôt que de rester sur le corps de la page.
    useEffect(() => title.current?.focus(), []);

    function payWithStripe() {
        setError(undefined);
        setPaying(true);
        api<StripeCheckoutSessionDto>("/stripe/checkout", {
            method: "POST",
            body: promo ? { promoCode: promo.code } : {},
        })
            .then((session) => {
                if (!session.url) {
                    throw new Error("Stripe did not return a checkout URL");
                }
                window.location.assign(session.url);
            })
            .catch((failure: unknown) => {
                setPaying(false);
                setError(purchaseErrorMessage(failure, "La commande n'a pas pu être passée."));
            });
    }

    if (!connected) return <Navigate to="/login" replace />;

    let content;
    if (cart.loading) {
        content = <Loading label="Chargement du panier…" />;
    } else if (!cart.data) {
        content = (
            <Message variant="error">
                Impossible de charger le panier.{" "}
                <Button variant="secondary" onClick={cart.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    } else if (cart.data.items.length === 0) {
        content = (
            <>
                <Message variant="empty">Il n'y a rien à payer.</Message>
                <p>
                    <Link to="/">Aller à la boutique</Link>
                </p>
            </>
        );
    } else {
        content = (
            <>
                <CheckoutSteps current={2} />
                {searchParams.get("canceled") === "true" && (
                    <Message variant="error">
                        Paiement annulé. Aucun paiement Stripe ni débit de cuivre n'a été effectué.
                    </Message>
                )}
                <Payment
                    cart={cart.data}
                    promo={promo}
                    wallet={me.data?.wallet}
                    error={error}
                    paying={paying}
                    onPay={payWithStripe}
                />
            </>
        );
    }

    return (
        <section className="checkout">
            <h1 ref={title} tabIndex={-1}>
                Paiement
            </h1>
            {content}
        </section>
    );
}
