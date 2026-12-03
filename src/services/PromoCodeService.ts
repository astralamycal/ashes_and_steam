import { Prisma } from "../../generated/prisma/client.ts";
import type { CreatePromoCodeInput, UpdatePromoCodeInput } from "../models/promoCode.schema.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const promoCodeSelect = {
    id: true,
    code: true,
    discount: true,
    expiration: true,
    active: true,
} as const;

type PromoCodeRecord = Prisma.PromoCodeGetPayload<{ select: typeof promoCodeSelect }>;

interface PromoCodeDatabase {
    promoCode: {
        findMany(args: {
            orderBy: { id: "asc" };
            select: typeof promoCodeSelect;
        }): Promise<PromoCodeRecord[]>;
        create(args: {
            data: {
                code: string;
                discount: number;
                expiration: Date;
                active?: boolean;
            };
            select: typeof promoCodeSelect;
        }): Promise<PromoCodeRecord>;
        update(args: {
            where: { id: number };
            data: {
                code?: string;
                discount?: number;
                expiration?: Date;
                active?: boolean;
            };
            select: typeof promoCodeSelect;
        }): Promise<PromoCodeRecord>;
    };
}

export interface PromoCodeServiceContract {
    listPromoCodes(): Promise<PromoCodeRecord[]>;
    createPromoCode(input: CreatePromoCodeInput): Promise<PromoCodeRecord>;
    updatePromoCode(id: number, input: UpdatePromoCodeInput): Promise<PromoCodeRecord>;
}

export class PromoCodeService implements PromoCodeServiceContract {
    constructor(private readonly db: PromoCodeDatabase = getPrismaClient()) {}

    listPromoCodes(): Promise<PromoCodeRecord[]> {
        return this.db.promoCode.findMany({ orderBy: { id: "asc" }, select: promoCodeSelect });
    }

    async createPromoCode(input: CreatePromoCodeInput): Promise<PromoCodeRecord> {
        try {
            return await this.db.promoCode.create({
                data: {
                    ...input,
                    expiration: new Date(input.expiration),
                },
                select: promoCodeSelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async updatePromoCode(id: number, input: UpdatePromoCodeInput): Promise<PromoCodeRecord> {
        const { expiration, ...data } = input;
        try {
            return await this.db.promoCode.update({
                where: { id },
                data: {
                    ...data,
                    ...(expiration === undefined ? {} : { expiration: new Date(expiration) }),
                },
                select: promoCodeSelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    private mapDatabaseError(error: unknown): unknown {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return new ApiServiceError(
                    404,
                    "PROMO_CODE_NOT_FOUND",
                    "Promo code does not exist",
                );
            }
            if (error.code === "P2002") {
                return new ApiServiceError(409, "PROMO_CODE_TAKEN", "Promo code already exists");
            }
        }
        return error;
    }
}
