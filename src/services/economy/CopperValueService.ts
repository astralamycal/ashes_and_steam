import { Prisma } from "../../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import type { CreateCopperValueInput } from "../../shared/schemas/copperValue.schema.ts";
import { toCopperValueDto } from "../../mappers/catalog.mapper.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { toCents } from "../checkout/checkoutHelpers.ts";
import { logEvent, type LogService } from "../colony/LogService.ts";
import { broadcast } from "../ws/Connection.ts";
import { signalPriceChange } from "./pricing.ts";

const copperValueSelect = {
    id: true,
    value: true,
    trend: true,
    date: true,
} as const;

export const COPPER_UPDATE_INTERVAL_MS = 2 * 60 * 60 * 1000;
const MAX_RANDOM_CHANGE_PERCENT = 2;
const MAX_COPPER_VALUE_CENTS = 9_999_999_999;

type CopperValueRecord = Prisma.CopperValueGetPayload<{ select: typeof copperValueSelect }>;

interface CopperValueDatabase {
    copperValue: {
        findMany(args: {
            where?: { date: { gte: Date } };
            orderBy: { date: "desc" };
            skip: number;
            take: number;
            select: typeof copperValueSelect;
        }): Promise<CopperValueRecord[]>;
        count(args: { where?: { date: { gte: Date } } }): Promise<number>;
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
    listValues(options?: CopperValueListOptions): Promise<CopperValuePage>;
    latestValue(): Promise<CopperValue>;
    createValue(input: CreateCopperValueInput): Promise<CopperValue>;
}

export interface CopperValueListOptions {
    days?: number;
    limit?: number;
    offset?: number;
}

export interface CopperValuePage {
    values: CopperValue[];
    total: number;
    limit: number;
    offset: number;
}

export class CopperValueService implements CopperValueServiceContract {
    constructor(
        private readonly db: CopperValueDatabase = getPrismaClient(),
        private readonly logs: Pick<LogService, "logEvent"> = { logEvent },
        private readonly notify: typeof broadcast = broadcast,
    ) {}

    async listValues(options: CopperValueListOptions = {}): Promise<CopperValuePage> {
        const limit = options.limit ?? 50;
        const offset = options.offset ?? 0;
        const where =
            options.days === undefined
                ? undefined
                : { date: { gte: new Date(Date.now() - options.days * 24 * 60 * 60 * 1000) } };
        const [values, total] = await Promise.all([
            this.db.copperValue.findMany({
                ...(where ? { where } : {}),
                orderBy: { date: "desc" },
                skip: offset,
                take: limit,
                select: copperValueSelect,
            }),
            this.db.copperValue.count(where ? { where } : {}),
        ]);
        return {
            values: values.map((value) => this.toView(value)),
            total,
            limit,
            offset,
        };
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
        const nextCents = toCents(input.value);
        const previousCents = latest ? toCents(latest.value.toFixed(2)) : nextCents;
        const trendCents = nextCents - previousCents;

        const created = await this.db.copperValue.create({
            data: {
                value: this.formatCents(nextCents),
                trend: this.formatCents(trendCents),
            },
            select: copperValueSelect,
        });

        const view = this.toView(created);
        await this.logs.logEvent(Type.INFO, "Copper value updated", LogCategory.MARKET);
        try {
            this.notify("public", "copper_value", toCopperValueDto(view));
        } catch (error) {
            console.error("Failed to broadcast copper value update", error);
        }
        await signalPriceChange("all");
        return view;
    }

    async fluctuateRandomly(random: () => number = Math.random): Promise<CopperValue | null> {
        const latest = await this.db.copperValue.findFirst({
            orderBy: { date: "desc" },
            select: copperValueSelect,
        });
        if (!latest) return null;

        const currentCents = Math.round(Number(latest.value.toFixed(2)) * 100);
        const maxChangeCents = Math.max(
            1,
            Math.floor((currentCents * MAX_RANDOM_CHANGE_PERCENT) / 100),
        );
        const changeCents = Math.floor(random() * maxChangeCents) + 1;
        const direction = random() < 0.5 ? -1 : 1;
        const nextCents = Math.min(
            MAX_COPPER_VALUE_CENTS,
            Math.max(1, currentCents + direction * changeCents),
        );

        return this.createValue({ value: String(nextCents / 100) });
    }

    private formatCents(cents: bigint): string {
        const sign = cents < 0 ? "-" : "";
        const abs = Math.abs(Number(cents));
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
