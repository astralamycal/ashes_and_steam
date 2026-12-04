import { Link, useOutletContext, useParams } from "react-router";
import CheckoutSteps from "../components/CheckoutSteps.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { orders, profile } from "../mocks/profile.ts";
import { formatCopper, lineTotal, orderNumber } from "../money.ts";
import ErrorPage from "./ErrorPage.tsx";

const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function OrderConfirmedPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { id } = useParams();

    if (!connected) {
        return (
            <p>
                <Link to="/login">Log in to see your order</Link>
            </p>
        );
    }

    const order = orders.find((item) => String(item.id) === id);
    if (!order) return <ErrorPage />;

    const number = orderNumber(order.id);
    const count = order.products.reduce((sum, line) => sum + line.quantity, 0);
    const byCopper = order.paymentMethod === "copper";

    return (
        <section className="order-confirmed">
            <h1>Order no. {number} accepted</h1>
            <CheckoutSteps current={4} />
            <p>Thank you. A confirmation e-mail is sent to {profile.email}.</p>

            <h2>Summary</h2>
            <dl>
                <dt>Date</dt>
                <dd>
                    <time dateTime={order.date}>{formatDateTime(order.date)}</time>
                </dd>
                <dt>Payment</dt>
                <dd>{byCopper ? "Copper" : "Bank card (test mode)"}</dd>
                <dt>Items</dt>
                <dd>{count}</dd>
                <dt>Total</dt>
                <dd>{formatCopper(order.totalPrice)}</dd>
                <dt>Status</dt>
                <dd>{order.status === "PAID" ? "Paid" : order.status}</dd>
                {byCopper && (
                    <>
                        <dt>Current balance</dt>
                        <dd>{formatCopper(profile.wallet.toFixed(2))}</dd>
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

            <h2>What now?</h2>
            <ul className="order-actions">
                <li>
                    <Link to={`/orders/${order.id}/invoice`}>View the invoice</Link>
                </li>
                <li>
                    <Link to="/">Back to the shop</Link>
                </li>
                <li>
                    <Link to="/profile/purchases">My purchases</Link>
                </li>
            </ul>
        </section>
    );
}
