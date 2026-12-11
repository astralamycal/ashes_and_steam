import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import { verifyPassword } from "../../utils/password.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { LogService } from "../colony/LogService.ts";
import { ApiError } from "../../middlewares/errors.ts";

export interface LoginInput {
    email: string;
    password: string;
}

export const InvalidCredentialsError = ApiError;
export const InvalidLoginInputError = ApiError;

export class LoginService {
    constructor(
        private readonly db = getPrismaClient(),
        private readonly accessLogs?: Pick<LogService, "logEvent">,
    ) {}

    async validateUser(input: LoginInput, options: { recordSuccess?: boolean } = {}) {
        if (!input || typeof input.email !== "string" || typeof input.password !== "string") {
            throw new ApiError(400, "INVALID_LOGIN_INPUT", "Login data is invalid");
        }

        const email = input.email.trim().toLowerCase();
        const password = input.password;

        if (!email || !password) {
            throw new ApiError(400, "INVALID_LOGIN_INPUT", "Login data is invalid");
        }

        if (!email.includes("@")) {
            throw new ApiError(400, "INVALID_EMAIL", "Login data is invalid");
        }

        try {
            const user = await this.db.user.findUnique({
                where: { email },
            });

            if (!user) {
                await this.recordLoginAttempt(false);
                throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
            }

            const isPasswordValid = await verifyPassword(password, user.password);

            if (!isPasswordValid) {
                await this.recordLoginAttempt(false, user.id);
                throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
            }

            if (options.recordSuccess !== false) {
                await this.recordLoginAttempt(true, user.id);
            }
            return user;
        } catch (error) {
            if (error instanceof ApiError) {
                throw error;
            }

            throw new Error("LOGIN_FAILED");
        }
    }

    findUserById(id: number) {
        return this.db.user.findUnique({
            where: { id },
            select: { id: true, username: true, email: true, role: true },
        });
    }

    async recordSuccessfulLogin(userId: number): Promise<void> {
        await this.recordLoginAttempt(true, userId);
    }

    async recordRejectedTwoFactorCode(userId: number): Promise<void> {
        await this.recordAccessLog(Type.WARNING, "Code 2FA refusé", userId);
    }

    private async recordLoginAttempt(success: boolean, userId?: number): Promise<void> {
        await this.recordAccessLog(
            success ? Type.INFO : Type.WARNING,
            success ? "Successful login" : "Failed login",
            userId,
        );
    }

    private async recordAccessLog(type: Type, message: string, userId?: number): Promise<void> {
        try {
            const accessLogs = this.accessLogs ?? new LogService(this.db);
            await accessLogs.logEvent(
                type,
                message,
                LogCategory.SURVIVOR,
                userId === undefined ? {} : { userId },
            );
        } catch (error) {
            console.error("Failed to record authentication event", error);
        }
    }
}
