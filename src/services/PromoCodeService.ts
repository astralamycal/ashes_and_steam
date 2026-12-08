import { Prisma } from "../../generated/prisma/client.ts";
import type {
    CreatePromoCodeInput,
    UpdatePromoCodeInput,
} from "../shared/schemas/promoCode.schema.ts";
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
                discount: string;
                expiration: Date;
                active?: boolean;
            };
            select: typeof promoCodeSelect;
        }): Promise<PromoCodeRecord>;
        update(args: {
            where: { id: number };
            data: {
                code?: string;
                discount?: string;
                expiration?: Date;
                active?: boolean;
            };
            select: typeof promoCodeSelect;
        }): Promise<PromoCodeRecord>;
        findUnique(args: {
            where: { code: string };
            select: {
                id: true;
                code: true;
                discount: true;
                expiration: true;
                active: true;
                authorized_users: { select: { id: true } };
            };
        }): Promise<{
            id: number;
            code: string;
            discount: PromoCodeRecord["discount"];
            expiration: Date;
            active: boolean;
            authorized_users: { id: number }[];
        } | null>;
    };
    user: {
        findUnique(args: {
            where: { id: number };
            select: {
                promo_code_id: true;
                authorized_code: { select: { id: true } };
            };
        }): Promise<{
            promo_code_id: number | null;
            authorized_code: { id: number }[];
        } | null>;
    };
}

export interface PromoCodeServiceContract {
    listPromoCodes(): Promise<PromoCodeRecord[]>;
    createPromoCode(input: CreatePromoCodeInput): Promise<PromoCodeRecord>;
    updatePromoCode(id: number, input: UpdatePromoCodeInput): Promise<PromoCodeRecord>;
    validatePromoCode(
        code: string,
        userId: number,
    ): Promise<{
        id: number;
        code: string;
        discount: string;
        expiration: Date;
    }>;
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

    async validatePromoCode(
        code: string,
        userId: number,
    ): Promise<{ id: number; code: string; discount: string; expiration: Date }> {
        const [promoCode, user] = await Promise.all([
            this.db.promoCode.findUnique({
                where: { code },
                select: {
                    id: true,
                    code: true,
                    discount: true,
                    expiration: true,
                    active: true,
                    authorized_users: { select: { id: true } },
                },
            }),
            this.db.user.findUnique({
                where: { id: userId },
                select: {
                    promo_code_id: true,
                    authorized_code: { select: { id: true } },
                },
            }),
        ]);

        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }
        if (!promoCode || !promoCode.active || promoCode.expiration <= new Date()) {
            throw new ApiServiceError(
                400,
                "INVALID_PROMO_CODE",
                "Promo code is invalid or expired",
            );
        }

        const explicitlyAuthorized =
            promoCode.authorized_users.length === 0 ||
            promoCode.authorized_users.some(({ id }) => id === userId) ||
            user.authorized_code.some(({ id }) => id === promoCode.id) ||
            user.promo_code_id === promoCode.id;
        if (!explicitlyAuthorized) {
            throw new ApiServiceError(
                403,
                "PROMO_CODE_NOT_AUTHORIZED",
                "User is not authorized to use this promo code",
            );
        }

        return {
            id: promoCode.id,
            code: promoCode.code,
            discount: promoCode.discount.toFixed(2),
            expiration: promoCode.expiration,
        };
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
