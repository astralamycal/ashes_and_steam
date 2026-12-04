import { formatCopper } from "../money.ts";

type PricePoint = { price: string; created_at: string };

const formatDay = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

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
            <h2>Price over 7 days</h2>
            {/* Le tableau ci-dessous porte la même information que la courbe. */}
            <svg width="310" height="100" viewBox="0 0 310 100" aria-hidden="true">
                <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <details>
                <summary>Daily prices</summary>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Day</th>
                            <th scope="col">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {points.map((point) => (
                            <tr key={point.created_at}>
                                <th scope="row">
                                    <time dateTime={point.created_at}>
                                        {formatDay(point.created_at)}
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
