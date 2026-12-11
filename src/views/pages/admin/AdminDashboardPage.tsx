import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import type {
    AdminOrderDto,
    AdminSalesStatsDto,
    AirStatusDto,
    DecreeDto,
} from "../../../shared/dto/index.ts";
import { orderStatusLabels, useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import AdminCounter from "../../components/admin/AdminCounter.tsx";
import Button from "../../components/ui/Button.tsx";
import ConfirmDelete from "../../components/ui/ConfirmDelete.tsx";
import Message from "../../components/ui/Message.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import { formatCopper, orderNumber } from "../../utils/money.ts";
import { useApi } from "../../hooks/useApi.ts";
import "../../assets/styles/admin-dashboard.css";

const shortcuts = [
    ["/admin/products", "+ Ajouter un article"],
    ["/admin/votes/new", "Créer un vote"],
    ["/admin/events", "Créer un événement"],
    ["/survivors", "Voir le journal"],
] as const;

// Jour de la semaine d'une date AAAA-MM-JJ (UTC, comme les statistiques du serveur).
const weekDay = (date: string) => {
    const day = new Date(`${date}T00:00:00Z`)
        .toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" })
        .replace(".", "");
    return day.charAt(0).toUpperCase() + day.slice(1);
};

export default function AdminDashboardPage() {
    const air = useApi<AirStatusDto>("/air");
    const alertAction = useAdminAction(air.retry);
    const [confirmAlert, setConfirmAlert] = useState(false);
    const setAlert = (active: boolean) =>
        alertAction.run(
            () => api("/air/alert", { method: "POST", body: { active } }),
            active ? "Impossible de déclencher l'alerte." : "Impossible de lever l'alerte.",
        );
    const users = useApi<{ total: number }>("/admin/users?limit=1");
    const decrees = useApi<DecreeDto[]>("/decrees");
    const orders = useApi<{ transactions: AdminOrderDto[] }>("/admin/transactions?limit=3");
    const latestOrders = orders.data?.transactions ?? [];
    const stats = useApi<AdminSalesStatsDto>("/admin/transactions/stats");
    const sales = stats.data?.sales ?? [];
    const today = sales.at(-1);
    // Barre la plus haute = meilleure journée ; toutes à 0 si rien n'a été vendu.
    const best = Math.max(0, ...sales.map((day) => Number(day.copper)));
    const salesLabel = stats.data
        ? `Ventes : ${sales.map((day) => `${weekDay(day.start)} ${formatCopper(day.copper)}`).join(", ")}`
        : "Ventes : N/A";

    return (
        <section className="admin-page admin-dashboard admin-fit">
            <ConfirmDelete
                target={confirmAlert ? "l'alerte rouge" : null}
                verb="Déclencher"
                message="Déclencher l'alerte rouge ? Les 10 articles les plus vendus prennent 10 % jusqu'à ce que l'alerte soit levée, et tous les habitants voient le bandeau rouge."
                onConfirm={() => setAlert(true)}
                onClose={() => setConfirmAlert(false)}
            />
            <h1>Tableau de bord</h1>
            <p className="admin-subtitle">Salle des machines · état de la colonie en direct</p>
            {alertAction.error && <Message variant="error">{alertAction.error}</Message>}
            <div className="admin-dashboard-grid">
                <AdminCounter label="Habitants" value={users.data?.total} />
                <AdminCounter label="Commandes du jour" value={today?.orders} />
                <AdminCounter label="Cuivre encaissé" value={today && formatCopper(today.copper)} />
                <AdminCounter
                    label="Votes en cours"
                    value={decrees.data?.filter((d) => d.open).length}
                />

                <section className="admin-plate admin-wide">
                    <h2>Ventes — 7 derniers jours</h2>
                    <div className="admin-screen admin-chart" role="img" aria-label={salesLabel}>
                        {sales.length === 0 ? (
                            <p className="admin-chart-empty">N/A</p>
                        ) : (
                            sales.map((day) => (
                                <div key={day.start} className="admin-chart-day">
                                    <span
                                        className="admin-chart-bar"
                                        title={formatCopper(day.copper)}
                                        style={
                                            {
                                                "--height": best
                                                    ? `${(Number(day.copper) / best) * 100}%`
                                                    : "0%",
                                            } as CSSProperties
                                        }
                                    />
                                    <span className="admin-chart-label">{weekDay(day.start)}</span>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="admin-plate admin-narrow admin-air-plate">
                    <h2>Qualité de l'air</h2>
                    {air.data && (
                        <Button
                            className={
                                air.data.alert
                                    ? "admin-air-toggle"
                                    : "admin-air-toggle button-danger"
                            }
                            variant={air.data.alert ? "secondary" : "primary"}
                            onClick={() =>
                                air.data?.alert ? setAlert(false) : setConfirmAlert(true)
                            }
                        >
                            {/* Sur mobile, la fin du libellé est masquée à l'écran mais reste lue. */}
                            {air.data.alert ? (
                                <>
                                    Lever<span className="admin-air-toggle-end"> l'alerte</span>
                                </>
                            ) : (
                                <>
                                    Alerte<span className="admin-air-toggle-end"> rouge</span>
                                </>
                            )}
                        </Button>
                    )}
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
                                        Mesure toutes les 10 s · WebSocket
                                    </p>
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
        </section>
    );
}
