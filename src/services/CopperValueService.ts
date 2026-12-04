import { Prisma } from "../../generated/prisma/client.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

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

    private toView(value: CopperValueRecord): CopperValue {
        return {
            id: value.id,
            value: value.value.toFixed(2),
            trend: value.trend.toFixed(2),
            date: value.date,
        };
    }
}
