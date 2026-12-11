import { hashPassword } from "../../utils/password.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { Prisma, type User } from "../../../generated/prisma/client.ts";
import type { RegisterInput } from "../../shared/schemas/auth.schema.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import { logEvent, type LogService } from "../colony/LogService.ts";
import { ApiError } from "../../middlewares/errors.ts";
import {
    getPrismaErrorFields,
    isPrismaErrorCode,
    isPrismaKnownRequestError,
} from "../../utils/PrismaErrors.ts";

interface RegisterDatabase {
    promoCode: {
        findUnique(args: {
            where: { id: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
    };
    user: {
        create(args: { data: Prisma.UserUncheckedCreateInput }): Promise<User>;
        delete?(args: { where: Prisma.UserWhereUniqueInput }): Promise<User>;
    };
}

export type UserInput = RegisterInput;

export const InvalidRegistrationInputError = ApiError;
export const RegistrationConflictError = ApiError;

export class RegisterService {
    constructor(
        private readonly db: RegisterDatabase = getPrismaClient(),
        private readonly logs: Pick<LogService, "logEvent"> = { logEvent },
    ) {}

    async saveUserToDb(user: UserInput) {
        if (
            !user ||
            typeof user.username !== "string" ||
            typeof user.email !== "string" ||
            typeof user.password !== "string"
        ) {
            throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "Registration data is invalid");
        }

        const username = user.username.trim();
        const email = user.email.trim().toLowerCase();
        const password = user.password;

        if (!username || !email || !password) {
            throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "Registration data is invalid");
        }

        if (password.length < 8) {
            throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "PASSWORD_TOO_SHORT");
        }

        if (!email.includes("@")) {
            throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "INVALID_EMAIL");
        }

        if (
            user.promoCodeId !== undefined &&
            (!Number.isInteger(user.promoCodeId) || user.promoCodeId <= 0)
        ) {
            throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "INVALID_PROMO_CODE_ID");
        }

        if (user.promoCodeId !== undefined) {
            const promoCode = await this.db.promoCode.findUnique({
                where: { id: user.promoCodeId },
                select: { id: true },
            });
            if (!promoCode) {
                throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "INVALID_PROMO_CODE_ID");
            }
        }

        const hashedPassword = await hashPassword(password);
        const data: Prisma.UserUncheckedCreateInput = {
            username,
            email,
            password: hashedPassword,
            role: "User",
            ...(user.promoCodeId !== undefined && {
                promo_code_id: user.promoCodeId,
            }),
        };

        let account: User;
        try {
            account = await this.db.user.create({ data });
        } catch (error) {
            if (isPrismaKnownRequestError(error)) {
                if (isPrismaErrorCode(error, "P2003") && user.promoCodeId !== undefined) {
                    throw new ApiError(400, "INVALID_REGISTRATION_INPUT", "INVALID_PROMO_CODE_ID");
                }

                if (!isPrismaErrorCode(error, "P2002")) {
                    throw error;
                }

                const fields = getPrismaErrorFields(error);

                if (fields.some((field) => field.includes("email"))) {
                    throw new ApiError(409, "EMAIL_TAKEN", "The email address is already in use.");
                }

                if (fields.some((field) => field.includes("username"))) {
                    throw new ApiError(409, "USERNAME_TAKEN", "The username is already taken.");
                }

                throw new ApiError(
                    409,
                    "USER_ALREADY_EXISTS",
                    "User with the given credentials already exists.",
                );
            }

            throw error;
        }

        try {
            await this.logs.logEvent(Type.INFO, "Account registered", LogCategory.SURVIVOR, {
                userId: account.id,
            });
        } catch (error) {
            console.error("Failed to record account registration", error);
        }

        return account;
    }

    async deleteUser(id: number): Promise<void> {
        if (!this.db.user.delete) {
            throw new Error("User deletion is unavailable");
        }
        await this.db.user.delete({ where: { id } });
    }
}
