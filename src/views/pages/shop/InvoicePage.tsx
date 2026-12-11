import { Link, Navigate, useOutletContext, useParams } from "react-router";
import type { AdminOrderDto, MeProfileDto, OrderDto } from "../../../shared/dto/index.ts";
import Button from "../../components/ui/Button.tsx";
import Message from "../../components/ui/Message.tsx";
import Loading from "../../components/ui/Loading.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { formatCopper, fromCents, lineTotal, orderNumber, toCents } from "../../utils/money.ts";
import type { Purchase } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import ErrorPage from "../ErrorPage.tsx";
import "../../assets/styles/invoice.css";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { timeZone: "UTC" });

type InvoiceProps = {
    order: Purchase;
    // Absent tant que l'API ne renvoie pas le pseudo ni l'e-mail.
    customer?: { username?: string; email?: string };
    // Un admin vient de la liste des commandes, un habitant de ses achats.
    back?: { to: string; label: string };
};

export function Invoice({
    order,
    customer,
    back = { to: "/profile/purchases", label: "Retour à mes achats" },
}: InvoiceProps) {
    const invoice = `F-${new Date(order.date).getUTCFullYear()}-${orderNumber(order.id)}`;
    const subtotal = order.products.reduce(
        (sum, line) => sum + toCents(lineTotal(line.unitPrice, line.quantity)),
        0,
    );
    const billedTo = [customer?.username, customer?.email].filter(Boolean).join(" · ");

    return (
        <section className="invoice-page">
            <h1>Facture {invoice}</h1>
            <div className="invoice-actions">
                <Link to={back.to}>{back.label}</Link>
                {/* La boîte d'impression du navigateur permet aussi d'enregistrer en PDF. */}
                <Button onClick={() => window.print()}>Imprimer ou enregistrer en PDF</Button>
            </div>

            <article className="invoice">
                <header>
                    <h2>Ashes &amp; Steam</h2>
                    <p>
                        {invoice} · <time dateTime={order.date}>{formatDate(order.date)}</time>
                    </p>
                </header>
                <dl>
                    {billedTo && (
                        <>
                            <dt>Facturé à</dt>
                            <dd>{billedTo}</dd>
                        </>
                    )}
                    <dt>Commande</dt>
                    <dd>n° {orderNumber(order.id)} · payée en cuivre</dd>
                </dl>

                <table>
                    <thead>
                        <tr>
                            <th scope="col">Article</th>
                            <th scope="col">Qté</th>
                            <th scope="col">Prix unitaire</th>
                            <th scope="col">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {order.products.map((line) => (
                            <tr key={line.productId}>
                                <th scope="row">{line.name}</th>
                                <td>{line.quantity}</td>
                                <td>{formatCopper(line.unitPrice)}</td>
                                <td>{formatCopper(lineTotal(line.unitPrice, line.quantity))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <dl className="invoice-totals">
                    <dt>Sous-total</dt>
                    <dd>{formatCopper(fromCents(subtotal))}</dd>
                    <dt>Remise</dt>
                    <dd>−{formatCopper(order.discountAmount)}</dd>
                    <dt>Total</dt>
                    <dd>{formatCopper(order.totalPrice)}</dd>
                </dl>
                <p className="invoice-stamp">Payée</p>
                <footer>
                    <p>Générée automatiquement par la boutique. Conservez-la pour vos comptes.</p>
                </footer>
            </article>
        </section>
    );
}

export default function InvoicePage() {
    const role = useOutletContext<Role>() ?? "Guest";
    const connected = role !== "Guest";
    const admin = role === "Admin";
    const { id } = useParams();
    // L'admin lit n'importe quelle commande ; /transactions ne renvoie que celles du compte connecté.
    const order = useApi<OrderDto | AdminOrderDto>(
        connected ? `${admin ? "/admin" : ""}/transactions/${id}` : null,
    );
    const me = useApi<MeProfileDto>(connected && !admin ? "/me" : null);

    if (!connected) return <Navigate to="/login" replace />;
    if (order.loading) return <Loading label="Chargement de la facture…" />;
    // 400 : identifiant qui n'est pas un nombre.
    if (order.error?.status === 404 || order.error?.status === 400) return <ErrorPage />;
    if (!order.data) {
        return (
            <Message variant="error">
                Impossible de charger la facture.{" "}
                <Button variant="secondary" onClick={order.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    }
    // Pas de facture sans paiement.
    if (order.data.status !== "PAID") return <ErrorPage />;

    if (admin && "user" in order.data) {
        return (
            <Invoice
                order={order.data}
                customer={order.data.user}
                back={{ to: "/admin/orders", label: "Retour aux commandes" }}
            />
        );
    }
    return <Invoice order={order.data} customer={me.data} />;
}
