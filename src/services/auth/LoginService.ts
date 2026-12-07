import { Type } from "../../../generated/prisma/enums.ts";
import { verifyPassword } from "../../utils/SecurityConfig.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { LogService } from "../LogService.ts";

export interface LoginInput {
    email: string;
    password: string;
}

export class InvalidLoginInputError extends Error {
    constructor(message = "INVALID_LOGIN_INPUT") {
        super(message);
        this.name = "InvalidLoginInputError";
    }
}

export class InvalidCredentialsError extends Error {
    constructor() {
        super("INVALID_CREDENTIALS");
        this.name = "InvalidCredentialsError";
    }
}

export class Login {
    constructor(
        private readonly db = getPrismaClient(),
        private readonly accessLogs?: Pick<LogService, "logEvent">,
    ) {}

    async validateUser(input: LoginInput) {
        if (!input || typeof input.email !== "string" || typeof input.password !== "string") {
            throw new InvalidLoginInputError();
        }

        const email = input.email.trim().toLowerCase();
        const password = input.password;

        if (!email || !password) {
            throw new InvalidLoginInputError();
        }

        if (!email.includes("@")) {
            throw new InvalidLoginInputError("INVALID_EMAIL");
        }

        try {
            const user = await this.db.user.findUnique({
                where: { email },
            });

            if (!user) {
                await this.recordLoginAttempt(false);
                throw new InvalidCredentialsError();
            }

            const isPasswordValid = await verifyPassword(password, user.password);

            if (!isPasswordValid) {
                await this.recordLoginAttempt(false, user.id);
                throw new InvalidCredentialsError();
            }

            await this.recordLoginAttempt(true, user.id);
            return user;
        } catch (error) {
            if (error instanceof InvalidCredentialsError) {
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

    private async recordLoginAttempt(success: boolean, userId?: number): Promise<void> {
        try {
            const accessLogs = this.accessLogs ?? new LogService(this.db);
            await accessLogs.logEvent(
                success ? Type.INFO : Type.WARNING,
                success ? "Successful login" : "Failed login",
                userId === undefined ? {} : { userId },
            );
        } catch (error) {
            console.error("Failed to record login attempt", error);
        }
    }
}
