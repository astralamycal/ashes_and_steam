import type { FormEvent } from "react";
import type { CopperValueDto } from "../../../shared/dto/index.ts";
import { useAdminAction } from "../../api/adminApi.ts";
import { api } from "../../api/api.ts";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import PriceChart from "../../components/shop/PriceChart.tsx";
import type { useApi } from "../../hooks/useApi.ts";

type EditorCopperPanelProps = {
    copper: ReturnType<typeof useApi<CopperValueDto[]>>;
    // Cours publiés, du plus ancien au plus récent.
    history: CopperValueDto[];
};

export default function EditorCopperPanel({ copper, history }: EditorCopperPanelProps) {
    const publish = useAdminAction(copper.retry);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const value = Number(new FormData(form).get("value"));
        if (
            await publish.run(
                () => api("/copper-values", { method: "POST", body: { value } }),
                "Impossible de publier le cours.",
            )
        )
            form.reset();
    }

    return (
        <section className="admin-plate editor-copper">
            <h2>Cours du cuivre</h2>
            <Loaded state={copper}>
                {() =>
                    history.length > 0 ? (
                        <PriceChart
                            points={history.slice(-7).map((row) => ({
                                id: row.id,
                                price: row.value,
                                createdAt: row.date,
                            }))}
                        />
                    ) : (
                        <Message variant="empty">Aucun cours publié pour le moment.</Message>
                    )
                }
            </Loaded>
            <p className="editor-copper-period">7 derniers jours</p>
            <details className="admin-add editor-publish">
                <summary>Publier un nouveau cours</summary>
                <form onSubmit={submit}>
                    <Field
                        label="Nouveau cours (Cu)"
                        name="value"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                    />
                    <Button type="submit">Publier</Button>
                </form>
            </details>
            {publish.error && <Message variant="error">{publish.error}</Message>}
            <p className="editor-copper-note">
                Les prix suivent le cours et la demande automatiquement.
            </p>
        </section>
    );
}
