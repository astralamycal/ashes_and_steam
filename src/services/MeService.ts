import { Prisma } from "../../generated/prisma/client.ts";
import { LogCategory, Type } from "../../generated/prisma/enums.ts";
import type { UpdateMeInput } from "../models/me.schema.ts";
import type { AuthenticatedRole } from "../middlewares/auth.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { hashPassword, verifyPassword } from "../utils/SecurityConfig.ts";
import { ApiServiceError } from "./ApiServiceError.ts";
import { logEvent } from "./LogService.ts";
import { TwoFactorService } from "./auth/TwoFactorService.ts";

export interface MeProfile {
    id: number;
    username: string;
    email: string;
    role: AuthenticatedRole;
    wallet: string;
    twoFactorEnabled: boolean;
}

export interface MeExportData {
    exportedAt: string;
    profile: MeProfile;
    entries: unknown[];
    transactions: unknown[];
    votes: unknown[];
    likedProducts: unknown[];
    messages: {
        sent: unknown[];
        received: unknown[];
    };
    logs: unknown[];
}

export interface MeTwoFactorVerifier {
    sendTwoFactorCode(email: string): Promise<void>;
    verifyTwoFactorCode(email: string, value: string): Promise<boolean>;
}

export interface MeServiceContract {
    getProfile(userId: number): Promise<MeProfile>;
    requestTwoFactorCode(userId: number): Promise<{ maskedEmail: string }>;
    updateProfile(userId: number, input: UpdateMeInput): Promise<MeProfile>;
    exportData(userId: number, code?: string): Promise<MeExportData>;
    deleteAccount(userId: number, code: string): Promise<{ deleted: true }>;
}

export class MeService implements MeServiceContract {
    constructor(
        private readonly db = getPrismaClient(),
        private readonly twoFactor: MeTwoFactorVerifier = new TwoFactorService(),
    ) {}

    async getProfile(userId: number): Promise<MeProfile> {
        const user = await this.db.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                role: true,
                wallet: true,
                two_factor_auth: {
                    where: { enabled: true },
                    select: { enabled: true },
                    take: 1,
                },
            },
        });
        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }
        return {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            wallet: user.wallet?.toFixed(2) ?? "0.00",
            twoFactorEnabled: user.two_factor_auth[0]?.enabled ?? false,
        };
    }

    async requestTwoFactorCode(userId: number): Promise<{ maskedEmail: string }> {
        const user = await this.db.user.findUnique({
            where: { id: userId },
            select: { email: true },
        });
        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }
        await this.twoFactor.sendTwoFactorCode(user.email);
        return { maskedEmail: this.maskEmail(user.email) };
    }

    async updateProfile(userId: number, input: UpdateMeInput): Promise<MeProfile> {
        const user = await this.db.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                password: true,
                role: true,
                wallet: true,
                two_factor_auth: {
                    where: { enabled: true },
                    select: { enabled: true },
                    take: 1,
                },
            },
        });
        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }

        if (input.newPassword !== undefined) {
            const passwordValid = await verifyPassword(input.currentPassword!, user.password);
            if (!passwordValid) {
                throw new ApiServiceError(
                    401,
                    "INVALID_CREDENTIALS",
                    "Current password is incorrect",
                );
            }
        }

        await this.requireValidCode(user.email, input.code);

        try {
            const updated = await this.db.user.update({
                where: { id: userId },
                data: {
                    ...(input.username === undefined ? {} : { username: input.username }),
                    ...(input.email === undefined ? {} : { email: input.email }),
                    ...(input.newPassword === undefined
                        ? {}
                        : { password: await hashPassword(input.newPassword) }),
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    role: true,
                    wallet: true,
                    two_factor_auth: {
                        where: { enabled: true },
                        select: { enabled: true },
                        take: 1,
                    },
                },
            });

            return {
                id: updated.id,
                username: updated.username,
                email: updated.email,
                role: updated.role,
                wallet: updated.wallet?.toFixed(2) ?? "0.00",
                twoFactorEnabled: updated.two_factor_auth[0]?.enabled ?? false,
            };
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                throw new ApiServiceError(
                    409,
                    "USER_ALREADY_EXISTS",
                    "Username or email is already in use",
                );
            }
            throw error;
        }
    }

    async exportData(userId: number, code?: string): Promise<MeExportData> {
        const profile = await this.getProfile(userId);
        if (code !== undefined) {
            await this.requireValidCode(profile.email, code);
        }

        const [entries, transactions, votes, likedProducts, sentMessages, receivedMessages, logs] =
            await Promise.all([
                this.db.entry.findMany({
                    where: { userId },
                    orderBy: { date: "desc" },
                    select: { id: true, eventId: true, notes: true, date: true, shift: true },
                }),
                this.db.transaction.findMany({
                    where: { user_id: userId },
                    orderBy: { date: "desc" },
                    select: {
                        id: true,
                        total_price: true,
                        discountAmount: true,
                        status: true,
                        date: true,
                        products: {
                            select: {
                                product_id: true,
                                quantity: true,
                                unitPrice: true,
                                product: { select: { name: true } },
                            },
                        },
                    },
                }),
                this.db.vote.findMany({
                    where: { user_id: userId },
                    select: { id: true, decree_id: true, vote: true },
                }),
                this.db.productLike.findMany({
                    where: { user_id: userId },
                    select: {
                        product_id: true,
                        product: { select: { name: true } },
                    },
                }),
                this.db.message.findMany({
                    where: { sender_id: userId },
                    orderBy: { created_at: "desc" },
                    select: { id: true, receiver_id: true, content: true, created_at: true },
                }),
                this.db.message.findMany({
                    where: { receiver_id: userId },
                    orderBy: { created_at: "desc" },
                    select: { id: true, sender_id: true, content: true, created_at: true },
                }),
                this.db.log.findMany({
                    where: { user_id: userId },
                    orderBy: { created_at: "desc" },
                    select: {
                        id: true,
                        type: true,
                        category: true,
                        message: true,
                        created_at: true,
                    },
                }),
            ]);

        return {
            exportedAt: new Date().toISOString(),
            profile,
            entries,
            transactions: transactions.map((transaction) => ({
                id: transaction.id,
                totalPrice: transaction.total_price.toFixed(2),
                discountAmount: transaction.discountAmount.toFixed(2),
                status: transaction.status,
                date: transaction.date,
                products: transaction.products.map((item) => ({
                    productId: item.product_id,
                    name: item.product.name,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice.toFixed(2),
                })),
            })),
            votes,
            likedProducts: likedProducts.map((item) => ({
                productId: item.product_id,
                name: item.product.name,
            })),
            messages: { sent: sentMessages, received: receivedMessages },
            logs,
        };
    }

    async deleteAccount(userId: number, code: string): Promise<{ deleted: true }> {
        const user = await this.db.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, role: true },
        });
        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }
        if (user.role === "Admin") {
            const adminCount = await this.db.user.count({ where: { role: "Admin" } });
            if (adminCount <= 1) {
                throw new ApiServiceError(
                    409,
                    "LAST_ADMIN_REQUIRED",
                    "The last administrator cannot delete their account",
                );
            }
        }

        await this.requireValidCode(user.email, code);

        await this.db.$transaction(
            async (transaction) => {
                const current = await transaction.user.findUnique({
                    where: { id: userId },
                    select: { id: true, role: true },
                });
                if (!current) {
                    throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
                }
                if (current.role === "Admin") {
                    const adminCount = await transaction.user.count({ where: { role: "Admin" } });
                    if (adminCount <= 1) {
                        throw new ApiServiceError(
                            409,
                            "LAST_ADMIN_REQUIRED",
                            "The last administrator cannot delete their account",
                        );
                    }
                }

                await transaction.productTransaction.deleteMany({
                    where: { transaction: { user_id: userId } },
                });
                await transaction.transaction.deleteMany({ where: { user_id: userId } });
                await transaction.vote.deleteMany({
                    where: { OR: [{ user_id: userId }, { decree: { creator_id: userId } }] },
                });
                await transaction.decree.deleteMany({ where: { creator_id: userId } });
                await transaction.entry.deleteMany({ where: { userId } });
                await transaction.message.deleteMany({
                    where: { OR: [{ sender_id: userId }, { receiver_id: userId }] },
                });
                await transaction.user.delete({ where: { id: userId } });
            },
            { isolationLevel: "Serializable" },
        );

        await logEvent(Type.INFO, "User account deleted", LogCategory.SURVIVOR);
        return { deleted: true };
    }

    private async requireValidCode(email: string, code: string): Promise<void> {
        let valid = false;
        try {
            valid = await this.twoFactor.verifyTwoFactorCode(email, code);
        } catch (error) {
            if (
                error instanceof Error &&
                (error.message === "No 2FA code found for this user" ||
                    error.message === "2FA code has expired" ||
                    error.message === "2FA code has already been used")
            ) {
                valid = false;
            } else {
                throw error;
            }
        }

        if (!valid) {
            throw new ApiServiceError(
                401,
                "INVALID_TWO_FACTOR_CODE",
                "Verification code is invalid or expired",
            );
        }
    }

    private maskEmail(email: string): string {
        const [localPart, domain] = email.split("@");
        if (!localPart || !domain) {
            return "***";
        }
        return `${localPart.charAt(0)}···@${domain}`;
    }
}
