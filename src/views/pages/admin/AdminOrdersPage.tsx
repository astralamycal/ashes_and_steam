import { useState } from "react";
import { Link } from "react-router";
import type { AdminOrderDto, OrderStatus } from "../../../shared/dto/index.ts";
import { orderStatusLabels } from "../../adminApi.ts";
import FillerRows from "../../components/FillerRows.tsx";
import Loaded from "../../components/Loaded.tsx";
import Pagination from "../../components/Pagination.tsx";
import { formatCopper, orderNumber } from "../../money.ts";
import { useApi } from "../../useApi.ts";
import { useFitCount } from "../../useFitCount.ts";
import "../../assets/styles/admin-orders.css";

// Lignes affichées avant la mesure de l'écran, et sur tablette ou mobile.
const LIMIT = 7;
const CARDS = "(max-width: 1023px)";

const filters: [OrderStatus | "ALL", string][] = [
    ["ALL", "Toutes"],
    ["PAID", "Payées"],
    ["PENDING", "En attente"],
    ["FAILED", "Échouées"],
    ["CANCELED", "Annulées"],
];

const shortDate = (date: string) =>
    new Date(date)
        .toLocaleString("fr-FR", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        })
        .replace(" ", " · ");

export default function AdminOrdersPage() {
    const [offset, setOffset] = useState(0);
    const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [fit, limit] = useFitCount(LIMIT, "tbody tr", 1, CARDS);
    const orders = useApi<{ transactions: AdminOrderDto[]; total: number }>(
        `/admin/transactions?limit=${limit}&offset=${offset}`,
    );

    return (
        <section className="admin-page admin-orders admin-fit">
            <h1>Commandes</h1>
            <p className="admin-subtitle">Suivi des commandes et des paiements des habitants</p>
            <div className="admin-toolbar">
                <div className="admin-tabs" role="group" aria-label="Filtrer par statut">
                    {filters.map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={status === value}
                            onClick={() => setStatus(value)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <label className="admin-toolbar-search">
                    <span className="visually-hidden">Rechercher une commande</span>
                    <input
                        type="search"
                        placeholder="N° ou habitant…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </label>
            </div>
            <Loaded state={orders}>
                {({ transactions, total }) => {
                    const query = search.trim().toLowerCase().replace("#", "");
                    const list = transactions.filter(
                        (order) =>
                            (status === "ALL" || order.status === status) &&
                            `${orderNumber(order.id)} ${order.user.username}`
                                .toLowerCase()
                                .includes(query),
                    );
                    const selected = transactions.find(
                        (order) => order.id === (selectedId ?? list[0]?.id),
                    );
                    return (
                        <>
                            <div className="admin-fit-box" ref={fit}>
                                <table>
                                    <caption className="visually-hidden">
                                        Commandes de la colonie
                                    </caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">N°</th>
                                            <th scope="col">Habitant</th>
                                            <th scope="col">Date</th>
                                            <th scope="col">Articles</th>
                                            <th scope="col">Total</th>
                                            <th scope="col">Paiement</th>
                                            <th scope="col">Statut</th>
                                            <th scope="col">Détail</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {list.map((order) => (
                                            <tr key={order.id}>
                                                <th scope="row">#{orderNumber(order.id)}</th>
                                                <td>{order.user.username}</td>
                                                <td>
                                                    <time dateTime={order.date}>
                                                        {shortDate(order.date)}
                                                    </time>
                                                </td>
                                                <td>
                                                    {order.products.reduce(
                                                        (sum, line) => sum + line.quantity,
                                                        0,
                                                    )}
                                                </td>
                                                <td>{formatCopper(order.totalPrice)}</td>
                                                <td>N/A</td>
                                                <td>
                                                    <span
                                                        className={`admin-tag admin-status-${order.status.toLowerCase()}`}
                                                    >
                                                        {orderStatusLabels[order.status]}
                                                    </span>
                                                </td>
                                                <td>
                                                    <details
                                                        onToggle={(e) =>
                                                            e.currentTarget.open &&
                                                            setSelectedId(order.id)
                                                        }
                                                    >
                                                        <summary>
                                                            Détail
                                                            <span className="visually-hidden">
                                                                {" "}
                                                                de la commande #
                                                                {orderNumber(order.id)}
                                                            </span>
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
                                        <FillerRows
                                            count={limit - list.length}
                                            columns={8}
                                            empty={
                                                list.length === 0
                                                    ? "Aucune commande pour ces critères."
                                                    : undefined
                                            }
                                        />
                                    </tbody>
                                </table>
                            </div>
                            <Pagination
                                noun="Commandes"
                                total={total}
                                limit={limit}
                                offset={offset}
                                onChange={setOffset}
                            />
                            <div className="admin-plate admin-selected">
                                <p>
                                    {selected
                                        ? `Commande #${orderNumber(selected.id)} sélectionnée`
                                        : "Aucune commande sélectionnée"}
                                </p>
                                {selected && (
                                    <Link
                                        to={`/orders/${selected.id}/invoice`}
                                        className="admin-link"
                                    >
                                        Imprimer la facture
                                    </Link>
                                )}
                            </div>
                        </>
                    );
                }}
            </Loaded>
        </section>
    );
}
