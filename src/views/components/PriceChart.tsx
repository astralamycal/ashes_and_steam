import { formatCopper } from "../money.ts";
import type { PricePoint } from "../priceHistory.ts";

const formatDay = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

export default function PriceChart({ points }: { points: PricePoint[] }) {
    const prices = points.map((point) => Number(point.price));
    const low = Math.min(...prices);
    const range = Math.max(...prices) - low || 1;
    const line = prices
        .map((price, index) => {
            const x = (index / Math.max(prices.length - 1, 1)) * 300 + 5;
            const y = 95 - ((price - low) / range) * 90;
            return `${x},${y}`;
        })
        .join(" ");

    return (
        <section className="price-chart">
            <h2>Cours sur 7 jours</h2>
            {/* Le tableau ci-dessous porte la même information que la courbe. */}
            <svg width="310" height="100" viewBox="0 0 310 100" aria-hidden="true">
                <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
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
