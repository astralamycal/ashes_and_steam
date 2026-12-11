import type { ProductPriceHistoryDto } from "../../shared/dto/index.ts";

// Réponse de GET /api/products/:id/prices, du plus ancien au plus récent.
export type PricePoint = ProductPriceHistoryDto;

const DAY = 86_400_000;

// Les points de la semaine, précédés du dernier prix plus ancien : sans lui, une semaine
// sans changement n'aurait qu'un point et la courbe resterait vide.
export function lastWeek(history: PricePoint[], now = Date.now()) {
    const start = now - 7 * DAY;
    const before = history.findLast((point) => Date.parse(point.createdAt) < start);
    return [
        ...(before ? [before] : []),
        ...history.filter((point) => Date.parse(point.createdAt) >= start),
    ];
}

// Variation en %, à 1 décimale, depuis le dernier prix vieux d'au moins 24 h ; 0 sans référence.
export function priceTrend(history: PricePoint[], price: string, now = Date.now()) {
    const reference = Number(
        history.findLast((point) => Date.parse(point.createdAt) <= now - DAY)?.price,
    );
    return reference > 0 ? Math.round(((Number(price) - reference) / reference) * 1000) / 10 : 0;
}
