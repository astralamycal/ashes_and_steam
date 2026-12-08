import { Prisma } from "../../generated/prisma/client.ts";
import { alertPriceService, type AlertPriceService } from "./AlertPriceService.ts";

// Formule validée le 07/12 : docs/variation-prix.md.
// P = borner(B × (1 + D) × Fstock × Fcuivre, 0,50 × B, 2 × B), arrondi au centime.
// Le +10 % de l'Alerte Rouge est appliqué à la lecture par AlertPriceService, pas ici.

const Decimal = Prisma.Decimal;
type DecimalInput = Prisma.Decimal | string | number;

export const VIEW_WEIGHT = 0.02;
export const LIKE_WEIGHT = 0.05;
export const PURCHASE_WEIGHT = 0.1;
export const LOW_STOCK_THRESHOLD = 10;
export const LOW_STOCK_MAX_BOOST = 0.2;
export const COPPER_SENSITIVITY = 0.5;
export const COPPER_FACTOR_MIN = 0.8;
export const COPPER_FACTOR_MAX = 1.2;
export const PRICE_FLOOR_RATIO = 0.5;
export const PRICE_CEILING_RATIO = 2;
export const PURCHASE_WINDOW_DAYS = 7;
export const COPPER_REFERENCE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface PriceInputs {
    basePrice: DecimalInput;
    views: number;
    likes: number;
    recentPurchases: number;
    stock: number;
    copper: DecimalInput;
    copperReference: DecimalInput;
}

export interface CopperInputs {
    copper: DecimalInput;
    copperReference: DecimalInput;
}

export interface PriceChange {
    productId: number;
    name: string;
    price: string;
}

export type PricingDatabase = Pick<
    Prisma.TransactionClient,
    "product" | "productTransaction" | "copperValue" | "productPrice"
>;

function clamp(value: Prisma.Decimal, min: DecimalInput, max: DecimalInput): Prisma.Decimal {
    return Decimal.max(min, Decimal.min(max, value));
}

// ln(1 + n) : les premiers signaux comptent beaucoup, puis de moins en moins.
function weighted(weight: number, count: number): Prisma.Decimal {
    return new Decimal(1).plus(Math.max(0, count)).ln().times(weight);
}

export function computePrice(input: PriceInputs): Prisma.Decimal {
    const base = new Decimal(input.basePrice);

    const demand = weighted(VIEW_WEIGHT, input.views)
        .plus(weighted(LIKE_WEIGHT, input.likes))
        .plus(weighted(PURCHASE_WEIGHT, input.recentPurchases));

    // 10 unités ou plus : aucun effet ; dernier exemplaire : +20 %.
    const shortage = Decimal.max(
        0,
        new Decimal(LOW_STOCK_THRESHOLD).minus(input.stock).div(LOW_STOCK_THRESHOLD),
    );
    const stockFactor = shortage.times(LOW_STOCK_MAX_BOOST).plus(1);

    // Cuivre plus cher que d'habitude : il en faut moins, le prix en cuivre baisse.
    const copper = new Decimal(input.copper);
    const reference = new Decimal(input.copperReference);
    const copperFactor = reference.isZero()
        ? new Decimal(1)
        : clamp(
              new Decimal(1).minus(
                  copper.minus(reference).div(reference).times(COPPER_SENSITIVITY),
              ),
              COPPER_FACTOR_MIN,
              COPPER_FACTOR_MAX,
          );

    const raw = base.times(demand.plus(1)).times(stockFactor).times(copperFactor);
    const bounded = clamp(raw, base.times(PRICE_FLOOR_RATIO), base.times(PRICE_CEILING_RATIO));
    return bounded.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

// Cours actuel et moyenne des 30 derniers jours. Sans cours en base, le cuivre n'a aucun effet.
export async function getCopperInputs(
    db: PricingDatabase,
    now: Date = new Date(),
): Promise<CopperInputs> {
    const latest = await db.copperValue.findFirst({
        orderBy: { date: "desc" },
        select: { value: true },
    });
    if (!latest) {
        return { copper: 1, copperReference: 1 };
    }

    const average = await db.copperValue.aggregate({
        _avg: { value: true },
        where: { date: { gte: new Date(now.getTime() - COPPER_REFERENCE_DAYS * DAY_MS) } },
    });
    return { copper: latest.value, copperReference: average._avg.value ?? latest.value };
}

// Recalcule le prix d'un produit à partir de son état actuel.
// À appeler dans la même $transaction que l'action (vue, like, achat, stock, cuivre).
// N'écrit une ligne d'historique que si le prix change.
export async function refreshProductPrice(
    db: PricingDatabase,
    productId: number,
    options: { copper?: CopperInputs; now?: Date } = {},
): Promise<PriceChange | null> {
    const now = options.now ?? new Date();
    const product = await db.product.findUniqueOrThrow({
        where: { id: productId },
        select: {
            id: true,
            name: true,
            base_price: true,
            unit_price: true,
            vue: true,
            like: true,
            stock: true,
        },
    });

    const sold = await db.productTransaction.aggregate({
        _sum: { quantity: true },
        where: {
            product_id: productId,
            transaction: {
                is: {
                    status: "PAID",
                    date: { gte: new Date(now.getTime() - PURCHASE_WINDOW_DAYS * DAY_MS) },
                },
            },
        },
    });

    const price = computePrice({
        basePrice: product.base_price,
        views: product.vue,
        likes: product.like,
        recentPurchases: sold._sum.quantity ?? 0,
        stock: product.stock,
        ...(options.copper ?? (await getCopperInputs(db, now))),
    });

    if (price.equals(product.unit_price)) {
        return null;
    }

    await db.product.update({ where: { id: productId }, data: { unit_price: price } });
    await db.productPrice.create({ data: { product_id: productId, price } });
    return { productId, name: product.name, price: price.toFixed(2) };
}

// Nouveau cours du cuivre : tous les produits sont recalculés, le cours n'est lu qu'une fois.
export async function refreshAllPrices(
    db: PricingDatabase,
    now: Date = new Date(),
): Promise<PriceChange[]> {
    const copper = await getCopperInputs(db, now);
    const products = await db.product.findMany({ orderBy: { id: "asc" }, select: { id: true } });

    const changes: PriceChange[] = [];
    for (const { id } of products) {
        const change = await refreshProductPrice(db, id, { copper, now });
        if (change) changes.push(change);
    }
    return changes;
}

// À appeler APRÈS la transaction : le +10 % d'une Alerte Rouge en cours repart du nouveau prix.
// Dans la transaction, un rollback laisserait l'alerte calculée sur un prix absent de la base.
export function applyPriceChanges(
    changes: (PriceChange | null)[],
    alertPrices: Pick<AlertPriceService, "updateProductPrice"> = alertPriceService,
): void {
    for (const change of changes) {
        if (change) alertPrices.updateProductPrice(change.productId, change.name, change.price);
    }
}
