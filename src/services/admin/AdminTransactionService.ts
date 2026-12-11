import { Prisma } from "../../../generated/prisma/client.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import type { AdminSalesStatsDto } from "../../shared/dto/index.ts";
import { ApiServiceError } from "../ApiServiceError.ts";

const transactionSelect = {
    id: true,
    total_price: true,
    discountAmount: true,
    status: true,
    date: true,
    user: { select: { id: true, username: true, role: true } },
    products: {
        select: {
            product_id: true,
            quantity: true,
            unitPrice: true,
            product: { select: { name: true } },
        },
    },
} as const;

type TransactionRecord = Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>;

const statsSelect = { total_price: true, promo_code_id: true, date: true } as const;
type StatsRecord = Prisma.TransactionGetPayload<{ select: typeof statsSelect }>;

const DAY_MS = 24 * 60 * 60 * 1000;
// Graphiques du tableau de bord (7 jours) et des codes promo (30 jours, par semaine).
export const SALES_DAYS = 7;
export const USAGE_DAYS = 30;
export const USAGE_WEEKS = Math.ceil(USAGE_DAYS / 7);

interface TransactionDatabase {
    transaction: {
        findMany(args: {
            orderBy: { date: "desc" };
            skip: number;
            take: number;
            select: typeof transactionSelect;
        }): Promise<TransactionRecord[]>;
        findUnique(args: {
            where: { id: number };
            select: typeof transactionSelect;
        }): Promise<TransactionRecord | null>;
        count(): Promise<number>;
    };
}

interface StatsDatabase {
    transaction: {
        findMany(args: {
            where: { status: "PAID"; date: { gte: Date } };
            select: typeof statsSelect;
        }): Promise<StatsRecord[]>;
    };
}

export type AdminSalesStats = AdminSalesStatsDto;

export interface AdminTransaction {
    id: number;
    totalPrice: string;
    discountAmount: string;
    status: TransactionRecord["status"];
    date: Date;
    user: TransactionRecord["user"];
    products: {
        productId: number;
        name: string;
        quantity: number;
        unitPrice: string;
    }[];
}

export interface AdminTransactionServiceContract {
    listTransactions(options: {
        offset: number;
        limit: number;
    }): Promise<{ transactions: AdminTransaction[]; total: number }>;
    getTransaction(id: number): Promise<AdminTransaction>;
    getStats(now?: Date): Promise<AdminSalesStats>;
}

export class AdminTransactionService implements AdminTransactionServiceContract {
    constructor(
        private readonly db: TransactionDatabase = getPrismaClient(),
        private readonly statsDb: StatsDatabase = getPrismaClient(),
    ) {}

    async listTransactions(options: {
        offset: number;
        limit: number;
    }): Promise<{ transactions: AdminTransaction[]; total: number }> {
        const [records, total] = await Promise.all([
            this.db.transaction.findMany({
                orderBy: { date: "desc" },
                skip: options.offset,
                take: options.limit,
                select: transactionSelect,
            }),
            this.db.transaction.count(),
        ]);
        return { transactions: records.map((record) => this.toView(record)), total };
    }

    async getTransaction(id: number): Promise<AdminTransaction> {
        const record = await this.db.transaction.findUnique({
            where: { id },
            select: transactionSelect,
        });
        if (!record) {
            throw new ApiServiceError(404, "TRANSACTION_NOT_FOUND", "Transaction does not exist");
        }
        return this.toView(record);
    }

    // Commandes payées seulement : une commande en attente ou échouée n'a rien rapporté.
    async getStats(now = new Date()): Promise<AdminSalesStats> {
        const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        const first = today - (USAGE_DAYS - 1) * DAY_MS;
        const records = await this.statsDb.transaction.findMany({
            where: { status: "PAID", date: { gte: new Date(first) } },
            select: statsSelect,
        });
        const day = (offset: number) =>
            new Date(today - offset * DAY_MS).toISOString().slice(0, 10);

        const sales = Array.from({ length: SALES_DAYS }, (_, index) => ({
            start: day(SALES_DAYS - 1 - index),
            orders: 0,
            copper: new Prisma.Decimal(0),
        }));
        // Semaines comptées depuis aujourd'hui : la plus ancienne peut être incomplète.
        const promoUses = Array.from({ length: USAGE_WEEKS }, (_, index) => ({
            start: day(Math.min(USAGE_DAYS - 1, (USAGE_WEEKS - index) * 7 - 1)),
            uses: 0,
        }));

        for (const record of records) {
            const recordDay = Math.floor(record.date.getTime() / DAY_MS) * DAY_MS;
            const daysAgo = (today - recordDay) / DAY_MS;
            if (daysAgo < 0 || daysAgo >= USAGE_DAYS) continue;
            if (daysAgo < SALES_DAYS) {
                const slot = sales[SALES_DAYS - 1 - daysAgo];
                slot.orders += 1;
                slot.copper = slot.copper.add(record.total_price);
            }
            if (record.promo_code_id !== null) {
                promoUses[USAGE_WEEKS - 1 - Math.floor(daysAgo / 7)].uses += 1;
            }
        }

        return {
            sales: sales.map((slot) => ({ ...slot, copper: slot.copper.toFixed(2) })),
            promoUses,
        };
    }

    private toView(record: TransactionRecord): AdminTransaction {
        return {
            id: record.id,
            totalPrice: record.total_price.toFixed(2),
            discountAmount: record.discountAmount.toFixed(2),
            status: record.status,
            date: record.date,
            user: record.user,
            products: record.products.map((item) => ({
                productId: item.product_id,
                name: item.product.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice.toFixed(2),
            })),
        };
    }
}
