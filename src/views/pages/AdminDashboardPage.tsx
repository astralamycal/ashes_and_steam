import { Link } from "react-router";
import type { AirStatusDto } from "../../shared/dto/index.ts";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import Button from "../components/Button.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import { useApi } from "../useApi.ts";

const sections = [
    ["/admin/users", "Utilisateurs et rôles"],
    ["/admin/products", "Articles"],
    ["/admin/orders", "Commandes"],
    ["/admin/promo-codes", "Codes de réduction"],
    ["/admin/votes/new", "Créer un vote"],
    ["/admin/events", "Événements"],
    ["/survivors", "Voir le journal"],
] as const;

export default function AdminDashboardPage() {
    const air = useApi<AirStatusDto>("/air");
    const action = useAdminAction(air.retry);

    return (
        <section>
            <h1>Administration</h1>
            <nav aria-label="Sections d'administration">
                <ul>
                    {sections.map(([to, label]) => (
                        <li key={to}>
                            <Link to={to}>{label}</Link>
                        </li>
                    ))}
                </ul>
            </nav>
            <h2>Alerte Rouge</h2>
            <Loaded state={air}>
                {(status) => (
                    <>
                        <p role="status">
                            Soufre : {status.level} / {status.threshold}.{" "}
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
            {action.error && <Message variant="error">{action.error}</Message>}
        </section>
    );
}
