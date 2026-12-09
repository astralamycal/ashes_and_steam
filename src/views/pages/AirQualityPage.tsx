import ToxicityIndicator from "../components/ToxicityIndicator.tsx";
import type { AirStatusDto } from "../../shared/dto/index.ts";
import { useAirStatus } from "../useAirStatus.ts";

export function AirQualityView({ status }: { status?: AirStatusDto }) {
    if (!status) return <p>Chargement de la qualité de l'air…</p>;

    return (
        <section className="air-quality">
            <h1>Qualité de l'air</h1>
            <p>État : {status.alert ? "Alerte Rouge" : "Normal"}</p>
            <ToxicityIndicator level={status.level} threshold={status.threshold} />
            {status.alert && (
                <section>
                    <h2>Consignes</h2>
                    <p>
                        Fermez les vannes, portez un masque et suivez le journal des survivants.
                        L'alerte se lève d'elle-même quand le taux repasse sous le seuil.
                    </p>
                </section>
            )}
        </section>
    );
}

export default function AirQualityPage() {
    return <AirQualityView status={useAirStatus()} />;
}
