import { useEffect, useRef } from "react";
import { Link, Navigate, useOutletContext, useParams, useSearchParams } from "react-router";
import type { MeProfileDto, OrderDto } from "../../../shared/dto/index.ts";
import Button from "../../components/ui/Button.tsx";
import CheckoutSteps from "../../components/shop/CheckoutSteps.tsx";
import Message from "../../components/ui/Message.tsx";
import Loading from "../../components/ui/Loading.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { formatCopper, lineTotal, orderNumber } from "../../utils/money.ts";
import type { Purchase } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import ErrorPage from "../ErrorPage.tsx";
import "../../assets/styles/order-confirmed.css";

const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

const statuses = { PENDING: "En attente", PAID: "Payée", FAILED: "Échouée", CANCELED: "Annulée" };

type OrderConfirmedProps = {
    order: Purchase;
    paymentMethod?: "copper" | "stripe";
    // Absent tant que l'API ne renvoie pas le solde.
    wallet?: string;
};

export function OrderConfirmed({ order, paymentMethod = "copper", wallet }: OrderConfirmedProps) {
    const number = orderNumber(order.id);
    const count = order.products.reduce((sum, line) => sum + line.quantity, 0);
    const title = useRef<HTMLHeadingElement>(null);

    // Après le paiement, le focus arrive sur le titre plutôt que de rester sur le corps de la page.
    useEffect(() => title.current?.focus(), []);

    return (
        <section className="order-confirmed">
            <h1 ref={title} tabIndex={-1}>
                {order.status === "PENDING"
                    ? `Commande n° ${number} en attente de confirmation`
                    : order.status === "FAILED"
                      ? `Paiement de la commande n° ${number} échoué`
                      : order.status === "CANCELED"
                        ? `Commande n° ${number} annulée`
                        : `Commande n° ${number} acceptée`}
            </h1>
            <CheckoutSteps current={4} />
            <p>
                {order.status === "PENDING"
                    ? paymentMethod === "stripe"
                        ? "Stripe confirme le paiement. Actualisez cette page dans quelques instants pour voir le statut à jour."
                        : "Le paiement est en attente de confirmation. Actualisez cette page dans quelques instants."
                    : order.status === "PAID"
                      ? "Merci."
                      : "Aucun débit de cuivre n'a été effectué."}
            </p>

            <section className="order-recap">
                <h2>Récapitulatif</h2>
                <dl>
                    <dt>Date</dt>
                    <dd>
                        <time dateTime={order.date}>{formatDateTime(order.date)}</time>
                    </dd>
                    <dt>Paiement</dt>
                    <dd>{paymentMethod === "stripe" ? "Stripe et cuivre" : "Cuivre"}</dd>
                    <dt>Articles</dt>
                    <dd>{count}</dd>
                    <dt>Total</dt>
                    <dd>{formatCopper(order.totalPrice)}</dd>
                    <dt>Statut</dt>
                    <dd className="order-status">{statuses[order.status]}</dd>
                    {wallet !== undefined && (
                        <>
                            <dt>Solde actuel</dt>
                            <dd>{formatCopper(wallet)}</dd>
                        </>
                    )}
                </dl>
                <ul className="order-lines">
                    {order.products.map((line) => (
                        <li key={line.productId}>
                            {line.name} · {line.quantity} × {formatCopper(line.unitPrice)} ={" "}
                            {formatCopper(lineTotal(line.unitPrice, line.quantity))}
                        </li>
                    ))}
                </ul>
            </section>

            <section className="order-next">
                <h2>Et maintenant ?</h2>
                <ul className="order-actions">
                    <li>
                        <Link className="button button-primary" to={`/orders/${order.id}/invoice`}>
                            Voir la facture
                        </Link>
                    </li>
                    <li>
                        <Link className="button button-secondary" to="/">
                            Retour au comptoir
                        </Link>
                    </li>
                    <li>
                        <Link className="button button-secondary" to="/profile/purchases">
                            Suivre mes achats
                        </Link>
                    </li>
                </ul>
            </section>
        </section>
    );
}

export default function OrderConfirmedPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const order = useApi<OrderDto>(connected ? `/transactions/${id}` : null);
    const me = useApi<MeProfileDto>(connected ? "/me" : null);

    if (!connected) return <Navigate to="/login" replace />;
    if (order.loading) return <Loading label="Chargement de la commande…" />;
    // 400 : identifiant qui n'est pas un nombre.
    if (order.error?.status === 404 || order.error?.status === 400) return <ErrorPage />;
    if (!order.data) {
        return (
            <Message variant="error">
                Impossible de charger la commande.{" "}
                <Button variant="secondary" onClick={order.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    }

    return (
        <OrderConfirmed
            order={order.data}
            paymentMethod={searchParams.get("payment") === "stripe" ? "stripe" : "copper"}
            wallet={me.data?.wallet}
        />
    );
}
