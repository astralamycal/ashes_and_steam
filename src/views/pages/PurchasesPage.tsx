import { Link } from "react-router";
import Button from "../components/Button.tsx";
import Card from "../components/Card.tsx";
import Message from "../components/Message.tsx";
import { orders, type Order } from "../mocks/profile.ts";
import { formatCopper } from "../money.ts";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export function PurchaseList({ purchases }: { purchases: Order[] }) {
    if (purchases.length === 0) {
        return <Message variant="empty">No purchases yet.</Message>;
    }

    return (
        <ul className="purchase-list">
            {purchases.map((order) => {
                const count = order.products.reduce((total, line) => total + line.quantity, 0);
                const number = String(order.id).padStart(4, "0");

                return (
                    <li key={order.id}>
                        <Card
                            title={`Order no. ${number}`}
                            // La facture viendra du back : bouton sans effet pour l'instant.
                            actions={
                                <Button aria-label={`Invoice, order ${number}`}>Invoice</Button>
                            }
                        >
                            <p>
                                {count} {count === 1 ? "item" : "items"} ·{" "}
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
            <h1>My purchases</h1>
            <PurchaseList purchases={orders} />
            <p>
                <Link to="/profile">Back to my profile</Link>
            </p>
        </section>
    );
}
