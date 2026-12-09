import type { FormEvent } from "react";
import type { CopperValueDto } from "../../shared/dto/index.ts";
import { useAdminAction } from "../adminApi.ts";
import { api } from "../api.ts";
import Button from "../components/Button.tsx";
import CopperRateIndicator from "../components/CopperRateIndicator.tsx";
import Field from "../components/Field.tsx";
import Loaded from "../components/Loaded.tsx";
import Message from "../components/Message.tsx";
import PriceChart from "../components/PriceChart.tsx";
import ProductTable from "../components/ProductTable.tsx";
import type { Product } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";

type CopperRow = CopperValueDto;

export default function EditorPage() {
    const products = useApi<Product[]>("/products");
    const copper = useApi<CopperRow[]>("/copper-values");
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
        <section>
            <h1>Atelier de l'éditeur</h1>
            <p>Ajuster les prix et les quantités des articles, publier le cours du cuivre.</p>

            <h2>Articles</h2>
            <Loaded state={products}>
                {(list) => (
                    <ProductTable products={list} canDelete={false} onChanged={products.retry} />
                )}
            </Loaded>

            <h2>Cours du cuivre</h2>
            <Loaded state={copper}>
                {(rows) => {
                    const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
                    const latest = sorted.at(-1);
                    return latest ? (
                        <>
                            <CopperRateIndicator value={latest.value} trend={latest.trend} />
                            <PriceChart
                                points={sorted.slice(-7).map((row) => ({
                                    id: row.id,
                                    price: row.value,
                                    createdAt: row.date,
                                }))}
                            />
                        </>
                    ) : (
                        <Message variant="empty">Aucun cours publié pour le moment.</Message>
                    );
                }}
            </Loaded>
            <form onSubmit={submit}>
                <Field
                    label="Nouveau cours (Cu)"
                    name="value"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                />
                <Button type="submit">Publier le cours</Button>
            </form>
            {publish.error && <Message variant="error">{publish.error}</Message>}
        </section>
    );
}
