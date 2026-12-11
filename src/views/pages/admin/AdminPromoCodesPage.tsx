import { useState, type CSSProperties, type FormEvent } from "react";
import type { AdminSalesStatsDto, PromoCodeDto } from "../../../shared/dto/index.ts";
import { formatDate, useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import Message from "../../components/ui/Message.tsx";
import Pagination from "../../components/ui/Pagination.tsx";
import { formatCopper } from "../../utils/money.ts";
import { useApi } from "../../hooks/useApi.ts";
import { useFitCount } from "../../hooks/useFitCount.ts";
import "../../assets/styles/admin-promo-codes.css";

// Codes affichés avant la mesure de l'écran, et sur mobile (tous).
const ALL = 1000;
const SCROLLING = "(max-width: 767px)";
// Place gardée sous le tableau pour la pagination et le graphique d'utilisation.
const BELOW_TABLE = 260;

// Valeur d'un champ datetime-local (heure locale) à partir d'une date ISO.
const toLocalInput = (iso: string) => {
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function AdminPromoCodesPage() {
    const codes = useApi<PromoCodeDto[]>("/admin/promo-codes");
    // Utilisations par semaine sur 30 jours (commandes payées avec un code).
    const stats = useApi<AdminSalesStatsDto>("/admin/transactions/stats");
    const weeks = stats.data?.promoUses ?? [];
    const most = Math.max(0, ...weeks.map((week) => week.uses));
    const weekLabel = (start: string) => `${start.slice(8, 10)}/${start.slice(5, 7)}`;
    const usageLabel = stats.data
        ? `Utilisation : ${weeks.map((week) => `semaine du ${weekLabel(week.start)}, ${week.uses}`).join(" ; ")}`
        : "Utilisation : N/A";
    const action = useAdminAction(codes.retry);
    const [editing, setEditing] = useState<PromoCodeDto | null>(null);
    const [page, setPage] = useState(0);
    const [fit, pageSize] = useFitCount(ALL, "tbody tr", 1, SCROLLING, BELOW_TABLE);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const body = {
            code: data.get("code"),
            discount: Number(data.get("discount")).toFixed(2),
            expiration: new Date(String(data.get("expiration"))).toISOString(),
            active: data.get("active") === "on",
        };
        const saved = await action.run(
            () =>
                editing
                    ? api(`/admin/promo-codes/${editing.id}`, { method: "PATCH", body })
                    : api("/admin/promo-codes", { method: "POST", body }),
            editing
                ? "Impossible de modifier ce code."
                : "Impossible de créer le code (il existe peut-être déjà).",
        );
        if (saved) {
            form.reset();
            setEditing(null);
        }
    }

    if (codes.loading) return <p>Chargement...</p>;
    if (codes.error) return <Message variant="error">{codes.error.message}</Message>;

    const promoCodes = codes.data ?? [];
    const current = Math.min(page, Math.max(0, Math.ceil(promoCodes.length / pageSize) - 1));
    const shown = promoCodes.slice(current * pageSize, (current + 1) * pageSize);

    return (
        <section className="admin-page admin-promo admin-fit">
            <h1>Codes de réduction</h1>
            <p className="admin-subtitle">
                Chaque code retire un montant fixe en cuivre sur une commande.
            </p>
            <div className="admin-promo-grid">
                <form
                    key={editing?.id ?? "new"}
                    className="admin-plate admin-promo-form"
                    onSubmit={save}
                >
                    <h2>{editing ? "Modifier le code" : "Nouveau code"}</h2>
                    <Field
                        label="Code"
                        name="code"
                        required
                        maxLength={255}
                        defaultValue={editing?.code}
                    />
                    <Field
                        label="Montant (Cu)"
                        name="discount"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        defaultValue={editing?.discount}
                    />
                    <Field
                        label="Expire le"
                        name="expiration"
                        type="datetime-local"
                        required
                        defaultValue={editing ? toLocalInput(editing.expiration) : undefined}
                    />
                    <label className="admin-switch-label">
                        <input
                            type="checkbox"
                            name="active"
                            role="switch"
                            className="admin-switch"
                            defaultChecked={editing?.active ?? true}
                        />
                        Code actif dès sa création
                    </label>
                    <Button type="submit">
                        {editing ? "Enregistrer le code" : "Créer le code"}
                    </Button>
                    {editing && (
                        <Button variant="secondary" onClick={() => setEditing(null)}>
                            Annuler
                        </Button>
                    )}
                    <p className="admin-note">Le code est saisi au panier, en majuscules.</p>
                </form>
                <div className="admin-promo-side" ref={fit}>
                    {action.error && <Message variant="error">{action.error}</Message>}
                    <div>
                        {promoCodes.length === 0 ? (
                            <Message variant="empty">Aucun code de réduction.</Message>
                        ) : (
                            <table>
                                <caption className="visually-hidden">Codes de réduction</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Code</th>
                                        <th scope="col">Montant</th>
                                        <th scope="col">Expire le</th>
                                        <th scope="col">Utilisés</th>
                                        <th scope="col">Actif</th>
                                        <td />
                                    </tr>
                                </thead>
                                <tbody>
                                    {shown.map((promo) => (
                                        <tr key={promo.id}>
                                            <th scope="row">{promo.code}</th>
                                            <td>−{formatCopper(promo.discount)}</td>
                                            <td>
                                                {new Date(promo.expiration) < new Date() ? (
                                                    <span className="admin-tag admin-tag-danger">
                                                        Expiré
                                                    </span>
                                                ) : (
                                                    <time dateTime={promo.expiration}>
                                                        {formatDate(promo.expiration)}
                                                    </time>
                                                )}
                                            </td>
                                            <td>N/A</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={promo.active}
                                                    aria-label={`${promo.active ? "Désactiver" : "Activer"} ${promo.code}`}
                                                    className="admin-switch-button"
                                                    onClick={() =>
                                                        action.run(
                                                            () =>
                                                                api(
                                                                    `/admin/promo-codes/${promo.id}`,
                                                                    {
                                                                        method: "PATCH",
                                                                        body: {
                                                                            active: !promo.active,
                                                                        },
                                                                    },
                                                                ),
                                                            "Impossible de modifier ce code.",
                                                        )
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <Button
                                                    variant="secondary"
                                                    className="admin-edit-button"
                                                    aria-label={`Modifier ${promo.code}`}
                                                    onClick={() => setEditing(promo)}
                                                >
                                                    <span className="admin-edit-label">
                                                        Modifier
                                                    </span>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {promoCodes.length > pageSize && (
                        <Pagination
                            noun="Codes"
                            total={promoCodes.length}
                            limit={pageSize}
                            offset={current * pageSize}
                            onChange={(offset) => setPage(Math.floor(offset / pageSize))}
                        />
                    )}
                    <section className="admin-plate admin-promo-usage">
                        <h2>Utilisation — 30 jours</h2>
                        <div className="admin-screen admin-promo-chart">
                            <p>Codes utilisés par semaine</p>
                            <div role="img" aria-label={usageLabel} className="admin-bars">
                                {weeks.length === 0 ? (
                                    <p className="admin-bars-empty">N/A</p>
                                ) : (
                                    weeks.map((week) => (
                                        <div key={week.start} className="admin-bars-week">
                                            <span className="admin-bars-count">{week.uses}</span>
                                            <span
                                                className="admin-chart-bar"
                                                style={
                                                    {
                                                        "--height": most
                                                            ? `${(week.uses / most) * 100}%`
                                                            : "0%",
                                                    } as CSSProperties
                                                }
                                            />
                                            <span className="admin-bars-label">
                                                {weekLabel(week.start)}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </section>
    );
}
