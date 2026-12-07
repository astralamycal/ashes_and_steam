import { Prisma } from "../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { CreateCopperValueInput } from "../models/copperValue.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { logEvent } from "./LogService.ts";
import { broadcast } from "./ws/Connection.ts";

const copperValueSelect = {
    id: true,
    value: true,
    trend: true,
    date: true,
} as const;

type CopperValueRecord = Prisma.CopperValueGetPayload<{ select: typeof copperValueSelect }>;

interface CopperValueDatabase {
    copperValue: {
        findMany(args: {
            orderBy: { date: "desc" };
            select: typeof copperValueSelect;
        }): Promise<CopperValueRecord[]>;
        findFirst(args: {
            orderBy: { date: "desc" };
            select: typeof copperValueSelect;
        }): Promise<CopperValueRecord | null>;
        create(args: {
            data: { value: string; trend: string };
            select: typeof copperValueSelect;
        }): Promise<CopperValueRecord>;
    };
}

export interface CopperValue {
    id: number;
    value: string;
    trend: string;
    date: Date;
}

export interface CopperValueServiceContract {
    listValues(): Promise<CopperValue[]>;
    latestValue(): Promise<CopperValue>;
    createValue(input: CreateCopperValueInput): Promise<CopperValue>;
}

export class CopperValueService implements CopperValueServiceContract {
    constructor(private readonly db: CopperValueDatabase = getPrismaClient()) {}

    async listValues(): Promise<CopperValue[]> {
        const values = await this.db.copperValue.findMany({
            orderBy: { date: "desc" },
            select: copperValueSelect,
        });
        return values.map((value) => this.toView(value));
    }

    async latestValue(): Promise<CopperValue> {
        const value = await this.db.copperValue.findFirst({
            orderBy: { date: "desc" },
            select: copperValueSelect,
        });
        if (!value) {
            throw new ApiServiceError(
                404,
                "COPPER_VALUE_NOT_FOUND",
                "No copper value is available",
            );
        }
        return this.toView(value);
    }

    async createValue(input: CreateCopperValueInput): Promise<CopperValue> {
        const latest = await this.db.copperValue.findFirst({
            orderBy: { date: "desc" },
            select: copperValueSelect,
        });
        const nextCents = Math.round(input.value * 100);
        const previousCents = latest
            ? Math.round(Number(latest.value.toFixed(2)) * 100)
            : nextCents;
        const trendCents = nextCents - previousCents;

        const created = await this.db.copperValue.create({
            data: {
                value: this.formatCents(nextCents),
                trend: this.formatCents(trendCents),
            },
            select: copperValueSelect,
        });

        const view = this.toView(created);
        await logEvent(Type.INFO, "Copper value updated", LogCategory.MARKET);
        try {
            broadcast("public", "copper_value", view);
        } catch (error) {
            console.error("Failed to broadcast copper value update", error);
        }
        return view;
    }

    private formatCents(cents: number): string {
        const sign = cents < 0 ? "-" : "";
        const abs = Math.abs(cents);
        return `${sign}${Math.floor(abs / 100)}.${(abs % 100).toString().padStart(2, "0")}`;
    }

    private toView(value: CopperValueRecord): CopperValue {
        return {
            id: value.id,
            value: value.value.toFixed(2),
            trend: value.trend.toFixed(2),
            date: value.date,
        };
    }
}
