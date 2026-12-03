import { SULFUR_THRESHOLD } from "../mocks/air.ts";

export default function ToxicityIndicator({ level }: { level: number }) {
    return (
        <div className="toxicity">
            <p>Sulfur level: {level}%</p>
            <meter
                aria-label="Sulfur level"
                min={0}
                max={100}
                high={SULFUR_THRESHOLD}
                optimum={0}
                value={level}
            />
            <p>Alert threshold: {SULFUR_THRESHOLD}%</p>
        </div>
    );
}
