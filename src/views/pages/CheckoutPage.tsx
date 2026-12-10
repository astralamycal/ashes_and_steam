import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useOutletContext } from "react-router";
import type {
    CartDto,
    MeProfileDto,
    OrderDto,
    ValidatedPromoCodeDto,
} from "../../shared/dto/index.ts";
import type { CheckoutInput } from "../../shared/schemas/transaction.schema.ts";
import { api } from "../api.ts";
import { notifyCartChanged, purchaseErrorMessage } from "../cartApi.ts";
import Button from "../components/Button.tsx";
import CheckoutSteps from "../components/CheckoutSteps.tsx";
import Message from "../components/Message.tsx";
import Modal from "../components/Modal.tsx";
import Loading from "../components/Loading.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { discountOf, formatCopper, fromCents, toCents } from "../money.ts";
import type { Cart, Promo } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import "../assets/styles/checkout.css";

type PaymentProps = {
    cart: Cart;
    promo?: Promo;
    // Absent tant que l'API ne renvoie pas le solde.
    wallet?: string;
    error?: string;
    paying: boolean;
    onApprove: () => void;
};

export function Payment({ cart, promo, wallet, error, paying, onApprove }: PaymentProps) {
    const { items } = cart;
    const discount = discountOf(cart.total, promo);
    const total = fromCents(toCents(cart.total) - toCents(discount));
    const remaining = wallet === undefined ? undefined : toCents(wallet) - toCents(total);
    const missing = remaining !== undefined && remaining < 0 ? -remaining : 0;
    const [simulating, setSimulating] = useState(false);
    const [declined, setDeclined] = useState(false);
    const blocked = missing > 0;
    const payButton = useRef<HTMLButtonElement>(null);

    // Le dialogue se ferme et le bouton se réactive : le focus y revient pour lire l'erreur.
    useEffect(() => {
        if (error) payButton.current?.focus();
    }, [error]);

    function pay(event: FormEvent<HTMLFormElement>) {
        // Avant tout : le formulaire ne doit jamais partir dans l'adresse.
        event.preventDefault();
        setDeclined(false);
        setSimulating(true);
    }

    // Stripe ne fait que simuler l'étape de paiement : la commande est débitée en cuivre.
    function approve() {
        setSimulating(false);
        onApprove();
    }

    function decline() {
        setSimulating(false);
        setDeclined(true);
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
                        <input type="radio" name="method" value="copper" defaultChecked /> Payer
                        avec mon cuivre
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

                {declined && (
                    <Message variant="error">Paiement refusé. Rien n'a été débité.</Message>
                )}
                {error && <Message variant="error">{error}</Message>}
                <Button ref={payButton} type="submit" disabled={blocked || paying}>
                    Payer {formatCopper(total)}
                </Button>
            </form>
            <Modal title="Stripe, mode test" open={simulating} onClose={() => setSimulating(false)}>
                <p>Simulez le résultat du paiement. Aucun argent réel n'est prélevé.</p>
                <Button onClick={approve}>Approuver le paiement</Button>
                <Button variant="secondary" onClick={decline}>
                    Refuser le paiement
                </Button>
            </Modal>
            <p>
                <Link to="/cart">Retour au panier</Link>
            </p>
        </>
    );
}

export default function CheckoutPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const navigate = useNavigate();
    // Le code promo validé au panier : le serveur le revalide au paiement.
    const promo = (useLocation().state as { promo?: ValidatedPromoCodeDto } | null)?.promo;
    const cart = useApi<CartDto>(connected ? "/cart" : null);
    const me = useApi<MeProfileDto>(connected ? "/me" : null);
    const [error, setError] = useState<string>();
    const [paying, setPaying] = useState(false);
    const title = useRef<HTMLHeadingElement>(null);

    // Après une navigation, le focus arrive sur le titre plutôt que de rester sur le corps de la page.
    useEffect(() => title.current?.focus(), []);

    function approve() {
        setError(undefined);
        setPaying(true);
        api<OrderDto>("/transactions", {
            method: "POST",
            body: (promo ? { promoCode: promo.code } : {}) satisfies CheckoutInput,
        })
            // « replace » : revenir en arrière ne doit pas rouvrir un paiement déjà fait.
            .then((order) => {
                notifyCartChanged();
                navigate(`/orders/${order.id}/confirmed`, { replace: true });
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
                <Payment
                    cart={cart.data}
                    promo={promo}
                    wallet={me.data?.wallet}
                    error={error}
                    paying={paying}
                    onApprove={approve}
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
