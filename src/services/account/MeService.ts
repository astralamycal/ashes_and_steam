import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import type { MeExportDto } from "../../shared/dto/me-export.dto.ts";
import type { UpdateMeInput } from "../../shared/schemas/me.schema.ts";
import type { AuthenticatedRole } from "../../middlewares/auth.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { hashPassword, verifyPassword } from "../../utils/password.ts";
import { maskEmail } from "../../utils/maskEmail.ts";
import { collectAccountData, deleteAccountData } from "./accountData.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { logEvent } from "../colony/LogService.ts";
import { TwoFactorCodeUnavailableError, TwoFactorService } from "../auth/TwoFactorService.ts";
import { isPrismaErrorCode } from "../../utils/PrismaErrors.ts";

export interface MeProfile {
    id: number;
    username: string;
    email: string;
    role: AuthenticatedRole;
    wallet: string;
    twoFactorEnabled: boolean;
}

export type MeExportData = MeExportDto;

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
        return { maskedEmail: maskEmail(user.email) };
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
            if (isPrismaErrorCode(error, "P2002")) {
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

        return collectAccountData(this.db, userId, profile);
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

        await deleteAccountData(this.db, userId);

        await logEvent(Type.INFO, "User account deleted", LogCategory.SURVIVOR);
        return { deleted: true };
    }

    private async requireValidCode(email: string, code: string): Promise<void> {
        let valid = false;
        try {
            valid = await this.twoFactor.verifyTwoFactorCode(email, code);
        } catch (error) {
            if (error instanceof TwoFactorCodeUnavailableError) {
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
}
