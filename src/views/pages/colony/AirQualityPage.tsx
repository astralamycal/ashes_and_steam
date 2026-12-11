import { useEffect, useState } from "react";
import ToxicityIndicator from "../../components/colony/ToxicityIndicator.tsx";
import Loading from "../../components/ui/Loading.tsx";
import type { AirStatusDto } from "../../../shared/dto/index.ts";
import { useAirReadings } from "../../hooks/useAirStatus.ts";
import "../../assets/styles/air-quality.css";

// Intervalle de AIR_UPDATE_INTERVAL_MS côté serveur (AirService).
const MEASURE_EVERY_S = 10;

// « il y a 5 s », « il y a 3 min » ; N/A si la date manque ou est illisible.
export function elapsed(updatedAt: string | undefined, now: number) {
    const time = updatedAt ? Date.parse(updatedAt) : NaN;
    if (Number.isNaN(time)) return "N/A";
    const seconds = Math.max(0, Math.round((now - time) / 1000));
    if (seconds < 60) return `il y a ${seconds} s`;
    if (seconds < 3600) return `il y a ${Math.floor(seconds / 60)} min`;
    return `il y a ${Math.floor(seconds / 3600)} h`;
}

type ViewProps = {
    status?: AirStatusDto;
    // Le serveur n'a pas répondu : la page s'affiche quand même, avec N/A.
    failed?: boolean;
    history?: number[];
    now?: number;
};

export function AirQualityView({
    status,
    failed = false,
    history = [],
    now = Date.now(),
}: ViewProps) {
    if (!status && !failed)
        return (
            <Loading label="Chargement de la qualité de l'air…" className="air-quality-loading" />
        );

    const alert = status?.alert ?? false;
    const state = status ? (alert ? "Alerte Rouge" : "Normal") : "N/A";

    return (
        <section className={alert ? "air-quality air-quality-alert" : "air-quality"}>
            <h1>Qualité de l'air</h1>
            <p className="air-quality-state">État : {state}</p>
            <ToxicityIndicator level={status?.level} threshold={status?.threshold} />
            {alert ? (
                <section className="air-quality-panel air-quality-market">
                    <h2>Effets sur le marché</h2>
                    <ul>
                        <li>+10 % sur les 10 articles les plus vendus</li>
                        <li>Prix normaux dès la fin de l'alerte</li>
                    </ul>
                </section>
            ) : (
                <section className="air-quality-panel air-quality-last">
                    <h2>Dernière mesure</h2>
                    <p className="air-quality-when">{elapsed(status?.updatedAt, now)}</p>
                    <p>
                        Une mesure toutes les {MEASURE_EVERY_S} secondes (valeurs simulées par le
                        serveur).
                    </p>
                </section>
            )}
            {alert ? (
                <section className="air-quality-panel air-quality-instructions">
                    <h2>Consignes</h2>
                    <p>
                        Fermez les vannes, portez un masque et suivez le journal des survivants.
                        L'alerte se lève d'elle-même quand le taux repasse sous le seuil.
                    </p>
                </section>
            ) : (
                <section className="air-quality-panel air-quality-history">
                    <h2>Dernières mesures</h2>
                    {history.length === 0 ? (
                        <p className="air-quality-empty">N/A</p>
                    ) : (
                        <div className="air-history">
                            {status && (
                                <span
                                    className="air-history-threshold"
                                    style={{ bottom: `${status.threshold}%` }}
                                    aria-hidden="true"
                                />
                            )}
                            <ol aria-label="Taux de soufre mesurés, du plus ancien au plus récent">
                                {history.map((level, index) => (
                                    <li key={index} style={{ height: `${level}%` }}>
                                        <span className="visually-hidden">{level} %</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}
                </section>
            )}
        </section>
    );
}

export default function AirQualityPage() {
    const { status, failed, history } = useAirReadings();
    // « il y a X s » avance chaque seconde.
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    return <AirQualityView status={status} failed={failed} history={history} now={now} />;
}
