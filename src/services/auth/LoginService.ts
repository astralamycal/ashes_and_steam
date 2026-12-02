import { verifyPassword } from "../../utils/SecurityConfig.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";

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
    constructor(private readonly db = getPrismaClient()) {}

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
                throw new InvalidCredentialsError();
            }

            const isPasswordValid = await verifyPassword(password, user.password);

            if (!isPasswordValid) {
                throw new InvalidCredentialsError();
            }

            return user;
        } catch (error) {
            if (error instanceof InvalidCredentialsError) {
                throw error;
            }

            throw new Error("LOGIN_FAILED");
        }
    }
}
