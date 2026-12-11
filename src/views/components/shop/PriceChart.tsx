import { formatCopper } from "../../utils/money.ts";
import type { PricePoint } from "../../utils/priceHistory.ts";
import "../../assets/styles/price-chart.css";

const formatDay = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

const formatShortDay = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "UTC",
    });

// Repère de la maquette (524 × 126) : courbe entre x 16 et 508, y 32 (plus haut) et 98 (plus bas).
const WIDTH = 524;

export default function PriceChart({ points }: { points: PricePoint[] }) {
    const prices = points.map((point) => Number(point.price));
    const low = Math.min(...prices);
    const range = Math.max(...prices) - low || 1;
    const coords = prices.map((price, index) => ({
        x: 16 + (index / Math.max(prices.length - 1, 1)) * 492,
        y: 98 - ((price - low) / range) * 66,
    }));
    const line = coords.map(({ x, y }) => `${x},${y}`).join(" ");
    const last = coords.at(-1)?.x ?? 16;

    return (
        <section className="price-chart">
            <h2>Cours sur 7 jours</h2>
            {/* Le tableau ci-dessous porte la même information que la courbe et les dates. */}
            <div className="price-chart-screen" aria-hidden="true">
                <svg
                    width={WIDTH}
                    height="126"
                    viewBox={`0 0 ${WIDTH} 126`}
                    preserveAspectRatio="none"
                >
                    <path
                        className="price-chart-grid"
                        d={`M0 32H${WIDTH}M0 63H${WIDTH}M0 95H${WIDTH}`}
                    />
                    <polygon className="price-chart-area" points={`16,106 ${line} ${last},106`} />
                    <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" />
                    {coords.map(({ x, y }, index) => (
                        <path
                            key={points[index].id}
                            className="price-chart-point"
                            d={`M${x} ${y}h0`}
                        />
                    ))}
                </svg>
                <ol className="price-chart-days">
                    {points.map((point, index) =>
                        // Une date sur deux, la plus récente toujours, comme sur la maquette.
                        (points.length - 1 - index) % 2 === 0 ? (
                            <li
                                key={point.id}
                                style={{ left: `${(coords[index].x / WIDTH) * 100}%` }}
                            >
                                {formatShortDay(point.createdAt)}
                            </li>
                        ) : null,
                    )}
                </ol>
            </div>
            <details>
                <summary>Prix par jour</summary>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Jour</th>
                            <th scope="col">Prix</th>
                        </tr>
                    </thead>
                    <tbody>
                        {points.map((point) => (
                            <tr key={point.id}>
                                <th scope="row">
                                    <time dateTime={point.createdAt}>
                                        {formatDay(point.createdAt)}
                                    </time>
                                </th>
                                <td>{formatCopper(point.price)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </section>
    );
}
