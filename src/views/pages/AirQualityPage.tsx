import ToxicityIndicator from "../components/ToxicityIndicator.tsx";
import { currentReading, isRedAlert } from "../mocks/air.ts";

export default function AirQualityPage({ level = currentReading.sulfur }: { level?: number }) {
    const alert = isRedAlert(level);

    return (
        <section className="air-quality">
            <h1>Air quality</h1>
            <p>Status: {alert ? "Red Alert" : "Normal"}</p>
            <ToxicityIndicator level={level} />
            {alert && (
                <section>
                    <h2>Instructions</h2>
                    <p>
                        Close the valves, wear a mask and follow the survivors journal. The alert
                        clears by itself when the level drops below the threshold.
                    </p>
                </section>
            )}
        </section>
    );
}
