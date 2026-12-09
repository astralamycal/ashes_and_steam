import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { AdminOrderDto, AirStatusDto, DecreeDto } from "../../shared/dto/index.ts";
import { orderStatusLabels, useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import Button from "../components/Button.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import { formatCopper, orderNumber } from "../money.ts";
import { useApi } from "../useApi.ts";
import "../assets/styles/admin-dashboard.css";

const shortcuts = [
    ["/admin/products", "+ Ajouter un article"],
    ["/admin/votes/new", "Créer un vote"],
    ["/admin/events", "Créer un événement"],
    ["/survivors", "Voir le journal"],
] as const;

const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

// Sans donnée (pas encore de route ou chargement raté), le compteur affiche « N/A ».
function Counter({
    label,
    value,
    delta,
}: {
    label: string;
    value?: string | number;
    delta?: string;
}) {
    return (
        <div className="admin-plate admin-counter">
            <p className="admin-counter-label">
                {label}
                {delta && <span className="admin-counter-delta">{delta}</span>}
            </p>
            <p className="admin-screen admin-counter-value">{value ?? "N/A"}</p>
        </div>
    );
}

export default function AdminDashboardPage() {
    const air = useApi<AirStatusDto>("/air");
    const users = useApi<{ total: number }>("/admin/users?limit=1");
    const decrees = useApi<DecreeDto[]>("/decrees");
    const orders = useApi<{ transactions: AdminOrderDto[] }>("/admin/transactions?limit=3");
    const action = useAdminAction(air.retry);
    const latestOrders = orders.data?.transactions ?? [];

    return (
        <section className="admin-page admin-dashboard">
            <h1>Tableau de bord</h1>
            <p className="admin-subtitle">Salle des machines · état de la colonie en direct</p>
            <div className="admin-dashboard-grid">
                <Counter label="Habitants" value={users.data?.total} />
                <Counter label="Commandes du jour" />
                <Counter label="Cuivre encaissé" />
                <Counter
                    label="Votes en cours"
                    value={decrees.data?.filter((d) => d.open).length}
                />

                <section className="admin-plate admin-wide">
                    <h2>Ventes — 7 derniers jours</h2>
                    <div className="admin-screen admin-chart" role="img" aria-label="Ventes : N/A">
                        {weekDays.map((day) => (
                            <div key={day} className="admin-chart-day">
                                <span
                                    className="admin-chart-bar"
                                    style={{ "--height": "0%" } as CSSProperties}
                                />
                                <span className="admin-chart-label">{day}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="admin-plate admin-narrow">
                    <h2>Qualité de l'air</h2>
                    <div className="admin-screen admin-air">
                        <Loaded state={air}>
                            {(status) => (
                                <>
                                    <p className="admin-air-level">
                                        {status.level} %
                                        <span
                                            className={
                                                status.alert || status.manualAlert
                                                    ? "admin-tag admin-tag-danger"
                                                    : "admin-tag"
                                            }
                                        >
                                            {status.alert || status.manualAlert
                                                ? "ALERTE"
                                                : "NORMAL"}
                                        </span>
                                    </p>
                                    <p className="admin-air-label">Taux de soufre</p>
                                    <div
                                        className="admin-gauge"
                                        role="meter"
                                        aria-label="Taux de soufre"
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={status.level}
                                        style={
                                            {
                                                "--level": `${status.level}%`,
                                                "--threshold": `${status.threshold}%`,
                                            } as CSSProperties
                                        }
                                    />
                                    <p className="admin-air-label">
                                        Seuil d'alerte : {status.threshold} %
                                    </p>
                                    <p className="admin-air-note">
                                        Mesure toutes les 5 s · WebSocket
                                    </p>
                                    <p className="admin-air-label" role="status">
                                        {status.manualAlert
                                            ? "Alerte Rouge déclenchée manuellement."
                                            : status.alert
                                              ? "Alerte Rouge active (seuil dépassé)."
                                              : "Aucune alerte."}
                                    </p>
                                    <Button
                                        className="button-danger"
                                        onClick={() =>
                                            action.run(
                                                () =>
                                                    api("/air/alert", {
                                                        method: "POST",
                                                        body: { active: !status.manualAlert },
                                                    }),
                                                "Impossible de modifier l'alerte.",
                                            )
                                        }
                                    >
                                        {status.manualAlert
                                            ? "Lever l'Alerte Rouge"
                                            : "Déclencher l'Alerte Rouge"}
                                    </Button>
                                </>
                            )}
                        </Loaded>
                    </div>
                </section>

                <section className="admin-plate admin-wide">
                    <h2>Dernières commandes</h2>
                    <table>
                        <caption className="visually-hidden">Dernières commandes</caption>
                        <thead>
                            <tr>
                                <th scope="col">N°</th>
                                <th scope="col">Habitant</th>
                                <th scope="col">Total</th>
                                <th scope="col">Statut</th>
                                <td />
                            </tr>
                        </thead>
                        <tbody>
                            {latestOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>N/A</td>
                                </tr>
                            ) : (
                                latestOrders.map((order) => (
                                    <tr key={order.id}>
                                        <th scope="row">#{orderNumber(order.id)}</th>
                                        <td>{order.user.username}</td>
                                        <td>{formatCopper(order.totalPrice)}</td>
                                        <td>
                                            <span
                                                className={`admin-tag admin-status-${order.status.toLowerCase()}`}
                                            >
                                                {orderStatusLabels[order.status]}
                                            </span>
                                        </td>
                                        <td>
                                            <Link to="/admin/orders" className="admin-link">
                                                Voir
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </section>

                <section className="admin-plate admin-narrow">
                    <h2>Raccourcis</h2>
                    <nav aria-label="Raccourcis d'administration">
                        <ul className="admin-shortcuts">
                            {shortcuts.map(([to, label], index) => (
                                <li key={to}>
                                    <Link
                                        to={to}
                                        className={
                                            index === 0
                                                ? "admin-link admin-link-primary"
                                                : "admin-link"
                                        }
                                    >
                                        {label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </section>
            </div>
            {action.error && <Message variant="error">{action.error}</Message>}
        </section>
    );
}
