export default function ToxicityIndicator({
    level,
    threshold,
}: {
    level: number;
    threshold: number;
}) {
    return (
        <div className="toxicity">
            <p>Taux de soufre : {level} %</p>
            <meter
                aria-label="Taux de soufre"
                min={0}
                max={100}
                high={threshold}
                optimum={0}
                value={level}
            />
            <p>Seuil d'alerte : {threshold} %</p>
        </div>
    );
}
