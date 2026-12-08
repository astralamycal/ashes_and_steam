import type { FormEvent } from "react";
import { type PromoCode, formatDate, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import Field from "../../components/Field.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import { formatCopper } from "../../money.ts";
import { useApi } from "../../useApi.ts";

export default function AdminPromoCodesPage() {
    const codes = useApi<PromoCode[]>("/admin/promo-codes");
    const action = useAdminAction(codes.retry);

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const created = await action.run(
            () =>
                api("/admin/promo-codes", {
                    method: "POST",
                    body: {
                        code: data.get("code"),
                        discount: Number(data.get("discount")).toFixed(2),
                        expiration: new Date(String(data.get("expiration"))).toISOString(),
                    },
                }),
            "Impossible de créer le code (il existe peut-être déjà).",
        );
        if (created) form.reset();
    }

    return (
        <section>
            <h1>Codes de réduction</h1>
            <p>Chaque code retire un montant fixe en cuivre sur une commande.</p>
            <form onSubmit={create}>
                <Field label="Code" name="code" required maxLength={255} />
                <Field
                    label="Réduction (CPR)"
                    name="discount"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                />
                <Field label="Expire le" name="expiration" type="datetime-local" required />
                <Button type="submit">Créer le code</Button>
            </form>
            {action.error && <Message variant="error">{action.error}</Message>}
            <Loaded state={codes}>
                {(list) =>
                    list.length === 0 ? (
                        <Message variant="empty">Aucun code de réduction.</Message>
                    ) : (
                        <table>
                            <caption>Codes de réduction</caption>
                            <thead>
                                <tr>
                                    <th scope="col">Code</th>
                                    <th scope="col">Réduction</th>
                                    <th scope="col">Expiration</th>
                                    <th scope="col">Statut</th>
                                    <th scope="col">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {list.map((promo) => (
                                    <tr key={promo.id}>
                                        <th scope="row">{promo.code}</th>
                                        <td>{formatCopper(promo.discount)}</td>
                                        <td>
                                            <time dateTime={promo.expiration}>
                                                {formatDate(promo.expiration)}
                                            </time>
                                        </td>
                                        <td>{promo.active ? "Actif" : "Désactivé"}</td>
                                        <td>
                                            <Button
                                                variant="secondary"
                                                aria-label={`${promo.active ? "Désactiver" : "Activer"} ${promo.code}`}
                                                onClick={() =>
                                                    action.run(
                                                        () =>
                                                            api(`/admin/promo-codes/${promo.id}`, {
                                                                method: "PATCH",
                                                                body: { active: !promo.active },
                                                            }),
                                                        "Impossible de modifier ce code.",
                                                    )
                                                }
                                            >
                                                {promo.active ? "Désactiver" : "Activer"}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )
                }
            </Loaded>
        </section>
    );
}
