import { hashPassword } from "../../utils/SecurityConfig.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { Prisma, type User } from "../../../generated/prisma/client.ts";
import type { RegisterInput } from "../../shared/schemas/auth.schema.ts";
import { LogCategory, Type } from "../../../generated/prisma/enums.ts";
import { logEvent, type LogService } from "../LogService.ts";

interface RegisterDatabase {
    promoCode: {
        findUnique(args: {
            where: { id: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
    };
    user: {
        create(args: { data: Prisma.UserUncheckedCreateInput }): Promise<User>;
    };
}

export type UserInput = RegisterInput;

export class InvalidRegistrationInputError extends Error {
    constructor(message = "INVALID_REGISTRATION_INPUT") {
        super(message);
        this.name = "InvalidRegistrationInputError";
    }
}

export class RegistrationConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "RegistrationConflictError";
    }
}

export class Register {
    constructor(
        private readonly db: RegisterDatabase = getPrismaClient(),
        private readonly logs: Pick<LogService, "logEvent"> = { logEvent },
    ) {}

    async saveUsertoDB(user: UserInput) {
        if (
            !user ||
            typeof user.username !== "string" ||
            typeof user.email !== "string" ||
            typeof user.password !== "string"
        ) {
            throw new InvalidRegistrationInputError();
        }

        const username = user.username.trim();
        const email = user.email.trim().toLowerCase();
        const password = user.password;

        if (!username || !email || !password) {
            throw new InvalidRegistrationInputError();
        }

        if (password.length < 8) {
            throw new InvalidRegistrationInputError("PASSWORD_TOO_SHORT");
        }

        if (!email.includes("@")) {
            throw new InvalidRegistrationInputError("INVALID_EMAIL");
        }

        if (
            user.promoCodeId !== undefined &&
            (!Number.isInteger(user.promoCodeId) || user.promoCodeId <= 0)
        ) {
            throw new InvalidRegistrationInputError("INVALID_PROMO_CODE_ID");
        }

        if (user.promoCodeId !== undefined) {
            const promoCode = await this.db.promoCode.findUnique({
                where: { id: user.promoCodeId },
                select: { id: true },
            });
            if (!promoCode) {
                throw new InvalidRegistrationInputError("INVALID_PROMO_CODE_ID");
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
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === "P2003" && user.promoCodeId !== undefined) {
                    throw new InvalidRegistrationInputError("INVALID_PROMO_CODE_ID");
                }

                if (error.code !== "P2002") {
                    throw error;
                }

                const target = error.meta?.target;
                const fields = Array.isArray(target) ? target : [String(target)];

                if (fields.some((field) => field.includes("email"))) {
                    throw new RegistrationConflictError("EMAIL_TAKEN");
                }

                if (fields.some((field) => field.includes("username"))) {
                    throw new RegistrationConflictError("USERNAME_TAKEN");
                }

                throw new RegistrationConflictError("USER_ALREADY_EXISTS");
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
}
