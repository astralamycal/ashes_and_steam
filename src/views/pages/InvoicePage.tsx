import { Link, useOutletContext, useParams } from "react-router";
import Button from "../components/Button.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { orders, profile } from "../mocks/profile.ts";
import { formatCopper, fromCents, lineTotal, orderNumber, toCents } from "../money.ts";
import ErrorPage from "./ErrorPage.tsx";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC" });

export default function InvoicePage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { id } = useParams();

    if (!connected) {
        return (
            <p>
                <Link to="/login">Log in to see your invoice</Link>
            </p>
        );
    }

    const order = orders.find((item) => String(item.id) === id);
    // Pas de facture sans paiement.
    if (!order || order.status !== "PAID") return <ErrorPage />;

    const invoice = `F-${new Date(order.date).getUTCFullYear()}-${orderNumber(order.id)}`;
    const subtotal = order.products.reduce(
        (sum, line) => sum + toCents(lineTotal(line.unitPrice, line.quantity)),
        0,
    );

    return (
        <section className="invoice-page">
            <h1>Invoice {invoice}</h1>
            <div className="invoice-actions">
                <Link to="/profile/purchases">Back to my purchases</Link>
                {/* La boîte d'impression du navigateur permet aussi d'enregistrer en PDF. */}
                <Button onClick={() => window.print()}>Print or save as PDF</Button>
            </div>

            <article className="invoice">
                <header>
                    <h2>Ashes &amp; Steam</h2>
                    <p>
                        {invoice} · <time dateTime={order.date}>{formatDate(order.date)}</time>
                    </p>
                </header>
                <dl>
                    <dt>Billed to</dt>
                    <dd>
                        {profile.username} · {profile.email}
                    </dd>
                    <dt>Order</dt>
                    <dd>
                        #{orderNumber(order.id)} · paid{" "}
                        {order.paymentMethod === "copper" ? "in copper" : "by card (test mode)"}
                    </dd>
                </dl>

                <table>
                    <thead>
                        <tr>
                            <th scope="col">Item</th>
                            <th scope="col">Qty</th>
                            <th scope="col">Unit price</th>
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
                    <dt>Subtotal</dt>
                    <dd>{formatCopper(fromCents(subtotal))}</dd>
                    <dt>Discount</dt>
                    <dd>−{formatCopper(order.discountAmount)}</dd>
                    <dt>Total</dt>
                    <dd>{formatCopper(order.totalPrice)}</dd>
                </dl>
                <p className="invoice-stamp">Paid</p>
                <footer>
                    <p>Generated automatically by the shop. Keep it for your records.</p>
                </footer>
            </article>
        </section>
    );
}
