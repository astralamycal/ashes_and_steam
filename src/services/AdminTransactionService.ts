import { Prisma } from "../../generated/prisma/client.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const transactionSelect = {
    id: true,
    total_price: true,
    discountAmount: true,
    status: true,
    date: true,
    user: { select: { id: true, username: true, email: true } },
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
}

export class AdminTransactionService implements AdminTransactionServiceContract {
    constructor(private readonly db: TransactionDatabase = getPrismaClient()) {}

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
