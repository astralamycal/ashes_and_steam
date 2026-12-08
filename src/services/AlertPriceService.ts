import { Prisma, type PrismaClient } from "../../generated/prisma/client.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { broadcast } from "./ws/Connection.ts";

export const ALERT_PRICE_FACTOR = 1.1;
const SALES_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const TOP_SELLER_LIMIT = 10;

interface AlertProduct {
    productId: number;
    name: string;
    basePrice: string;
}

interface PriceAlertProduct {
    productId: number;
    name: string;
    price: string;
}

interface MemoryPricePoint {
    id: number;
    price: string;
    createdAt: Date;
}

export class AlertPriceService {
    private active = false;
    private products = new Map<number, AlertProduct>();
    private priceHistory = new Map<number, MemoryPricePoint[]>();
    private nextHistoryId = -1;

    constructor(
        private readonly db?: PrismaClient,
        private readonly notify: typeof broadcast = broadcast,
    ) {}

    isAffectedProduct(productId: number): boolean {
        return this.active && this.products.has(productId);
    }

    getEffectivePrice(productId: number, price: string | number | Prisma.Decimal): string {
        const basePrice = new Prisma.Decimal(price).toFixed(2);
        return this.isAffectedProduct(productId) ? this.applyFactor(basePrice) : basePrice;
    }

    updateProductPrice(productId: number, name: string, price: string | number): void {
        if (!this.isAffectedProduct(productId)) return;
        this.products.set(productId, {
            productId,
            name,
            basePrice: typeof price === "number" ? price.toFixed(2) : price,
        });
    }

    forgetProduct(productId: number): void {
        this.products.delete(productId);
    }

    getMemoryPriceHistory(productId: number): MemoryPricePoint[] {
        const oldestAllowed = Date.now() - SALES_WINDOW_MS;
        return (this.priceHistory.get(productId) ?? []).filter(
            (point) => point.createdAt.getTime() >= oldestAllowed,
        );
    }

    async setActive(active: boolean): Promise<void> {
        if (active === this.active) return;
        if (active) {
            await this.beginAlert();
            return;
        }

        const products = [...this.products.values()].map(({ productId, name, basePrice }) => ({
            productId,
            name,
            price: basePrice,
        }));
        for (const product of this.products.values()) {
            const alertPrice = this.applyFactor(product.basePrice);
            if (alertPrice !== product.basePrice) {
                this.recordPricePoint(product.productId, product.basePrice);
            }
        }
        this.active = false;
        this.products.clear();
        this.publish(false, products);
    }

    private async beginAlert(): Promise<void> {
        const now = new Date();
        const since = new Date(now.getTime() - SALES_WINDOW_MS);
        const soldLines = await this.getDatabase().productTransaction.findMany({
            where: {
                transaction: {
                    is: {
                        status: "PAID",
                        date: { gte: since, lte: now },
                    },
                },
            },
            select: {
                product_id: true,
                quantity: true,
                product: { select: { name: true, unit_price: true } },
            },
        });

        const sales = new Map<
            number,
            { quantity: number; name: string; basePrice: string }
        >();
        for (const line of soldLines) {
            const existing = sales.get(line.product_id);
            sales.set(line.product_id, {
                quantity: (existing?.quantity ?? 0) + line.quantity,
                name: line.product.name,
                basePrice: line.product.unit_price.toFixed(2),
            });
        }

        this.products = new Map(
            [...sales.entries()]
                .sort(([leftId, left], [rightId, right]) => {
                    return right.quantity - left.quantity || leftId - rightId;
                })
                .slice(0, TOP_SELLER_LIMIT)
                .map(([productId, product]) => [productId, { productId, ...product }]),
        );
        for (const product of this.products.values()) {
            const alertPrice = this.applyFactor(product.basePrice);
            if (alertPrice !== product.basePrice) {
                this.recordPricePoint(product.productId, alertPrice);
            }
        }
        this.active = true;
        this.publish(
            true,
            [...this.products.values()].map(({ productId, name, basePrice }) => ({
                productId,
                name,
                price: this.applyFactor(basePrice),
            })),
        );
    }

    private applyFactor(price: string): string {
        const match = /^(\d+)\.(\d{2})$/.exec(price);
        if (!match) throw new Error(`Invalid product price: ${price}`);
        const cents = BigInt(match[1]) * 100n + BigInt(match[2]);
        const adjustedCents = (cents * 11n + 5n) / 10n;
        return `${adjustedCents / 100n}.${(adjustedCents % 100n).toString().padStart(2, "0")}`;
    }

    private getDatabase(): PrismaClient {
        return this.db ?? getPrismaClient();
    }

    private recordPricePoint(productId: number, price: string): void {
        const oldestAllowed = Date.now() - SALES_WINDOW_MS;
        const points = (this.priceHistory.get(productId) ?? []).filter(
            (point) => point.createdAt.getTime() >= oldestAllowed,
        );
        points.push({ id: this.nextHistoryId, price, createdAt: new Date() });
        this.nextHistoryId -= 1;
        this.priceHistory.set(productId, points);
    }

    private publish(active: boolean, products: PriceAlertProduct[]): void {
        try {
            this.notify("public", "price_alert", {
                active,
                factor: active ? ALERT_PRICE_FACTOR : 1,
                products,
                updatedAt: new Date(),
            });
        } catch (error) {
            console.error("Failed to broadcast red alert price change", error);
        }
    }
}

export const alertPriceService = new AlertPriceService();
