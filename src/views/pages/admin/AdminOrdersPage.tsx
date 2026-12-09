import { useState } from "react";
import type { AdminOrderDto } from "../../../shared/dto/index.ts";
import { formatDate, orderStatusLabels } from "../../adminApi.ts";
import Loaded from "../../components/Loaded.tsx";
import Pagination from "../../components/Pagination.tsx";
import { formatCopper, orderNumber } from "../../money.ts";
import { useApi } from "../../useApi.ts";
import "../../assets/styles/admin-orders.css";

const LIMIT = 20;

export default function AdminOrdersPage() {
    const [offset, setOffset] = useState(0);
    const orders = useApi<{ transactions: AdminOrderDto[]; total: number }>(
        `/admin/transactions?limit=${LIMIT}&offset=${offset}`,
    );

    return (
        <section className="admin-page admin-orders">
            <h1>Commandes</h1>
            <p className="admin-subtitle">
                Suivi des commandes des habitants, de la plus récente à la plus ancienne.
            </p>
            <Loaded state={orders}>
                {({ transactions, total }) => (
                    <>
                        <table>
                            <caption>Commandes de la colonie</caption>
                            <thead>
                                <tr>
                                    <th scope="col">N°</th>
                                    <th scope="col">Habitant</th>
                                    <th scope="col">Date</th>
                                    <th scope="col">Articles</th>
                                    <th scope="col">Total</th>
                                    <th scope="col">Statut</th>
                                    <th scope="col">Détail</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((order) => (
                                    <tr key={order.id}>
                                        <th scope="row">#{orderNumber(order.id)}</th>
                                        <td>{order.user.username}</td>
                                        <td>
                                            <time dateTime={order.date}>
                                                {formatDate(order.date)}
                                            </time>
                                        </td>
                                        <td>
                                            {order.products.reduce(
                                                (sum, line) => sum + line.quantity,
                                                0,
                                            )}
                                        </td>
                                        <td>{formatCopper(order.totalPrice)}</td>
                                        <td>
                                            <span
                                                className={`admin-tag admin-status-${order.status.toLowerCase()}`}
                                            >
                                                {orderStatusLabels[order.status]}
                                            </span>
                                        </td>
                                        <td>
                                            <details>
                                                <summary>
                                                    Lignes de la commande #{orderNumber(order.id)}
                                                </summary>
                                                <ul>
                                                    {order.products.map((line) => (
                                                        <li key={line.productId}>
                                                            {line.quantity} × {line.name} (
                                                            {formatCopper(line.unitPrice)})
                                                        </li>
                                                    ))}
                                                </ul>
                                                {Number(order.discountAmount) > 0 && (
                                                    <p>
                                                        Remise : −
                                                        {formatCopper(order.discountAmount)}
                                                    </p>
                                                )}
                                            </details>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <Pagination
                            noun="Commandes"
                            total={total}
                            limit={LIMIT}
                            offset={offset}
                            onChange={setOffset}
                        />
                    </>
                )}
            </Loaded>
        </section>
    );
}
