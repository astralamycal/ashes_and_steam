import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { AirStatusDto } from "../../shared/dto/index.ts";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import Button from "../components/Button.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import { useApi } from "../useApi.ts";
import "../assets/styles/admin-dashboard.css";

const shortcuts = [
    ["/admin/products", "+ Ajouter un article"],
    ["/admin/votes/new", "Créer un vote"],
    ["/admin/events", "Créer un événement"],
    ["/survivors", "Voir le journal"],
] as const;

export default function AdminDashboardPage() {
    const air = useApi<AirStatusDto>("/air");
    const action = useAdminAction(air.retry);

    return (
        <section className="admin-page admin-dashboard">
            <h1>Tableau de bord</h1>
            <p className="admin-subtitle">Salle des machines · état de la colonie en direct</p>
            <div className="admin-dashboard-grid">
                <section className="admin-plate">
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
                                    <p className="admin-air-status" role="status">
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
                <section className="admin-plate">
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
