import { Prisma, type PrismaClient } from "../../../generated/prisma/client.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { alertPriceService, type AlertPriceService } from "./AlertPriceService.ts";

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

function weighted(weight: number, count: number): Prisma.Decimal {
    return new Decimal(1).plus(Math.max(0, count)).ln().times(weight);
}

export function computePrice(input: PriceInputs): Prisma.Decimal {
    const base = new Decimal(input.basePrice);

    const demand = weighted(VIEW_WEIGHT, input.views)
        .plus(weighted(LIKE_WEIGHT, input.likes))
        .plus(weighted(PURCHASE_WEIGHT, input.recentPurchases));

    const shortage = Decimal.max(
        0,
        new Decimal(LOW_STOCK_THRESHOLD).minus(input.stock).div(LOW_STOCK_THRESHOLD),
    );
    const stockFactor = shortage.times(LOW_STOCK_MAX_BOOST).plus(1);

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

export function applyPriceChanges(
    changes: (PriceChange | null)[],
    alertPrices: Pick<AlertPriceService, "updateProductPrice"> = alertPriceService,
): void {
    for (const change of changes) {
        if (change) alertPrices.updateProductPrice(change.productId, change.name, change.price);
    }
}

export type PriceTarget = readonly number[] | "all";
export type PriceRefresher = (target: PriceTarget) => Promise<PriceChange[]>;
export type PriceRefreshDatabase = Pick<PrismaClient, "$transaction">;

const noPriceRefresh: PriceRefresher = async () => [];
let refreshPrices: PriceRefresher = noPriceRefresh;

export function setPriceRefresher(refresher: PriceRefresher = noPriceRefresh): void {
    refreshPrices = refresher;
}

// Called after the action has committed: a like or a purchase must not fail because of the price.
export async function signalPriceChange(target: PriceTarget): Promise<PriceChange[]> {
    try {
        return await refreshPrices(target);
    } catch (error) {
        console.error("Failed to refresh product prices", error);
        return [];
    }
}

export function createDatabasePriceRefresher(
    db: PriceRefreshDatabase = getPrismaClient(),
    alertPrices: Pick<AlertPriceService, "updateProductPrice"> = alertPriceService,
): PriceRefresher {
    return async (target) => {
        const changes = await db.$transaction(async (transaction) => {
            if (target === "all") return refreshAllPrices(transaction);
            const copper = await getCopperInputs(transaction);
            const results: PriceChange[] = [];
            for (const productId of new Set(target)) {
                const change = await refreshProductPrice(transaction, productId, { copper });
                if (change) results.push(change);
            }
            return results;
        });
        applyPriceChanges(changes, alertPrices);
        return changes;
    };
}
