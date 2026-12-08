import { Link } from "react-router";
import Card from "../components/Card.tsx";
import Message from "../components/Message.tsx";
import { orders, type Order } from "../mocks/profile.ts";
import { formatCopper, orderNumber } from "../money.ts";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

export function PurchaseList({ purchases }: { purchases: Order[] }) {
    if (purchases.length === 0) {
        return <Message variant="empty">Aucun achat pour le moment.</Message>;
    }

    return (
        <ul className="purchase-list">
            {purchases.map((order) => {
                const count = order.products.reduce((total, line) => total + line.quantity, 0);
                const number = orderNumber(order.id);

                return (
                    <li key={order.id}>
                        <Card
                            title={`Commande n° ${number}`}
                            actions={
                                <Link
                                    to={`/orders/${order.id}/invoice`}
                                    aria-label={`Facture, commande ${number}`}
                                >
                                    Facture
                                </Link>
                            }
                        >
                            <p>
                                {count} {count === 1 ? "article" : "articles"} ·{" "}
                                <time dateTime={order.date}>{formatDate(order.date)}</time>
                            </p>
                            <p className="purchase-total">{formatCopper(order.totalPrice)}</p>
                        </Card>
                    </li>
                );
            })}
        </ul>
    );
}

export default function PurchasesPage() {
    return (
        <section className="purchases">
            <h1>Mes achats</h1>
            <PurchaseList purchases={orders} />
            <p>
                <Link to="/profile">Retour à mon profil</Link>
            </p>
        </section>
    );
}
