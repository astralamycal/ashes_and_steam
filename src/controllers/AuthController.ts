import type { RequestHandler } from "express";
import {
    InvalidCredentialsError,
    InvalidLoginInputError,
    Login,
    type LoginInput,
} from "../services/auth/LoginService.ts";
import {
    InvalidRegistrationInputError,
    Register,
    RegistrationConflictError,
    type UserInput,
} from "../services/auth/RegisterService.ts";
import type { AuthenticatedRole } from "../middlewares/auth.ts";
import { ApiError } from "../middlewares/errors.ts";
import { TwoFactorService } from "../services/auth/TwoFactorService.ts";

interface Account {
    id: number;
    username: string;
    email: string;
    role: AuthenticatedRole;
}

export interface AuthControllerServices {
    register?: {
        saveUsertoDB(input: UserInput): Promise<Account>;
    };
    login?: {
        validateUser(input: LoginInput): Promise<Account>;
    };
    twoFactor?: Pick<TwoFactorService, "sendTwoFactorCode">;
}

export class AuthController {
    constructor(private readonly services: AuthControllerServices = {}) {}

    register: RequestHandler = async (req, res, next) => {
        try {
            const register = this.services.register ?? new Register();
            const account = await register.saveUsertoDB(req.body as UserInput);
            await this.startSession(req, account);

            res.status(201).json({ data: { user: this.publicAccount(account) } });
        } catch (error) {
            next(this.mapAuthError(error));
        }
    };

    login: RequestHandler = async (req, res, next) => {
        try {
            const login = this.services.login ?? new Login();
            const account = await login.validateUser(req.body as LoginInput);
            const twoFactor = this.services.twoFactor ?? new TwoFactorService();
            await twoFactor.sendTwoFactorCode(account.email);

            await new Promise<void>((resolve, reject) => {
                req.session.regenerate((error) => (error ? reject(error) : resolve()));
            });

            req.session.pendingTwoFactor = {
                email: account.email,
                userId: account.id,
                attempts: 0,
            };

            await new Promise<void>((resolve, reject) => {
                req.session.save((error) => (error ? reject(error) : resolve()));
            });

            res.status(202).json({ data: { message: "Two-factor code sent" } });
        } catch (error) {
            next(this.mapAuthError(error));
        }
    };

    currentUser: RequestHandler = (req, res, next) => {
        const account = req.session.user;
        if (!account) {
            next(new ApiError(401, "UNAUTHENTICATED", "Authentication is required"));
            return;
        }

        res.status(200).json({ data: { user: account } });
    };

    logout: RequestHandler = (req, res, next) => {
        req.session.destroy((error) => {
            if (error) {
                next(error);
                return;
            }

            res.clearCookie("ashes.sid", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });
            res.status(200).json({ data: { authenticated: false } });
        });
    };

    private async startSession(
        req: Parameters<RequestHandler>[0],
        account: Account,
    ): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            req.session.regenerate((error) => (error ? reject(error) : resolve()));
        });

        req.session.user = {
            id: account.id,
            role: account.role,
        };

        await new Promise<void>((resolve, reject) => {
            req.session.save((error) => (error ? reject(error) : resolve()));
        });
    }

    private publicAccount(account: Account): Account {
        return {
            id: account.id,
            username: account.username,
            email: account.email,
            role: account.role,
        };
    }

    private mapAuthError(error: unknown): unknown {
        if (error instanceof InvalidRegistrationInputError) {
            return new ApiError(400, error.message, "Registration data is invalid");
        }
        if (error instanceof RegistrationConflictError) {
            return new ApiError(409, error.message, "An account already uses these details");
        }
        if (error instanceof InvalidLoginInputError) {
            return new ApiError(400, error.message, "Login data is invalid");
        }
        if (error instanceof InvalidCredentialsError) {
            return new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
        }
        return error;
    }
}
