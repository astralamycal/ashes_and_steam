// Taux et seuil absents (serveur injoignable) : « N/A » et pas de jauge.
export default function ToxicityIndicator({
    level,
    threshold,
}: {
    level?: number;
    threshold?: number;
}) {
    return (
        <div className="toxicity">
            <h2 className="toxicity-title">Taux de soufre</h2>
            <p className="toxicity-level">{level === undefined ? "N/A" : `${level} %`}</p>
            {level !== undefined && (
                <div className="toxicity-gauge">
                    <meter
                        className="toxicity-meter"
                        aria-label="Taux de soufre"
                        min={0}
                        max={100}
                        high={threshold}
                        optimum={0}
                        value={level}
                    />
                    {threshold !== undefined && (
                        <span
                            className="toxicity-mark"
                            style={{ left: `${threshold}%` }}
                            aria-hidden="true"
                        />
                    )}
                </div>
            )}
            <p className="toxicity-threshold">
                Seuil d'alerte : {threshold === undefined ? "N/A" : `${threshold} %`}
            </p>
        </div>
    );
}
