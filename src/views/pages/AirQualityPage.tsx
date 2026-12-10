import ToxicityIndicator from "../components/ToxicityIndicator.tsx";
import Loading from "../components/Loading.tsx";
import type { AirStatusDto } from "../../shared/dto/index.ts";
import { useAirStatus } from "../useAirStatus.ts";
import "../assets/styles/air-quality.css";

export function AirQualityView({ status }: { status?: AirStatusDto }) {
    if (!status)
        return (
            <Loading label="Chargement de la qualité de l'air…" className="air-quality-loading" />
        );

    return (
        <section className={status.alert ? "air-quality air-quality-alert" : "air-quality"}>
            <h1>Qualité de l'air</h1>
            <p className="air-quality-state">État : {status.alert ? "Alerte Rouge" : "Normal"}</p>
            <ToxicityIndicator level={status.level} threshold={status.threshold} />
            {status.alert && (
                <section className="air-quality-instructions">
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
