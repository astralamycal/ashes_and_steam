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
import {
    TwoFactorCodeUnavailableError,
    TwoFactorService,
} from "../services/auth/TwoFactorService.ts";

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
        validateUser(input: LoginInput, options?: { recordSuccess?: boolean }): Promise<Account>;
        findUserById(id: number): Promise<Account | null>;
        recordSuccessfulLogin(userId: number): Promise<void>;
        recordRejectedTwoFactorCode(userId: number): Promise<void>;
    };
    twoFactor?: Pick<TwoFactorService, "sendTwoFactorCode" | "verifyTwoFactorCode">;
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
            const account = await login.validateUser(req.body as LoginInput, {
                recordSuccess: false,
            });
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

    verifyTwoFactor: RequestHandler = async (req, res, next) => {
        try {
            const pending = req.session.pendingTwoFactor;
            if (!pending) {
                next(new ApiError(401, "TWO_FACTOR_REQUIRED", "No pending two-factor login"));
                return;
            }

            if (pending.attempts >= 5) {
                delete req.session.pendingTwoFactor;
                await this.saveSession(req);
                next(new ApiError(401, "TOO_MANY_ATTEMPTS", "Too many verification attempts"));
                return;
            }

            const twoFactor = this.services.twoFactor ?? new TwoFactorService();
            const { code } = req.body as { code: string };
            const valid = await twoFactor.verifyTwoFactorCode(pending.email, code);

            if (!valid) {
                const login = this.services.login ?? new Login();
                await login.recordRejectedTwoFactorCode(pending.userId);
                pending.attempts += 1;
                const attemptsExhausted = pending.attempts >= 5;
                if (attemptsExhausted) {
                    delete req.session.pendingTwoFactor;
                }
                await this.saveSession(req);
                next(
                    new ApiError(
                        401,
                        attemptsExhausted ? "TOO_MANY_ATTEMPTS" : "INVALID_TWO_FACTOR_CODE",
                        attemptsExhausted
                            ? "Too many verification attempts"
                            : "The verification code is invalid or expired",
                    ),
                );
                return;
            }

            const login = this.services.login ?? new Login();
            const account = await login.findUserById(pending.userId);
            if (!account) {
                delete req.session.pendingTwoFactor;
                await this.saveSession(req);
                next(new ApiError(401, "UNAUTHENTICATED", "The account is no longer available"));
                return;
            }

            await this.startSession(req, account);
            await login.recordSuccessfulLogin(account.id);
            res.status(200).json({ data: { user: this.publicAccount(account) } });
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

        await this.saveSession(req);
    }

    private async saveSession(req: Parameters<RequestHandler>[0]): Promise<void> {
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
        if (error instanceof TwoFactorCodeUnavailableError) {
            return new ApiError(
                401,
                "INVALID_TWO_FACTOR_CODE",
                "The verification code is invalid or expired",
            );
        }
        return error;
    }
}
