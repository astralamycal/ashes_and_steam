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
import type {
    LoginInput as LoginRequestInput,
    RegisterInput,
    VerifyTwoFactorInput,
} from "../shared/schemas/auth.schema.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import { toAuthenticatedUserDto, toPublicUser } from "../mappers/toDto.ts";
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

const REMEMBER_ME_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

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
    twoFactor?: {
        sendTwoFactorCode(email: string): Promise<void>;
        verifyTwoFactorCode?(email: string, value: string): Promise<boolean>;
    };
}

export class AuthController {
    constructor(private readonly services: AuthControllerServices = {}) {}

    register: ValidatedBodyHandler<RegisterInput> = async (req, res, next) => {
        try {
            const register = this.services.register ?? new Register();
            const account = await register.saveUsertoDB(req.body);
            const twoFactor = await this.startTwoFactorAuthentication(req, account, false);

            res.status(201).json({ data: twoFactor });
        } catch (error) {
            next(this.mapAuthError(error));
        }
    };

    login: ValidatedBodyHandler<LoginRequestInput> = async (req, res, next) => {
        try {
            const body = req.body;
            const login = this.services.login ?? new Login();
            const account = await login.validateUser(
                {
                    email: body.email,
                    password: body.password,
                },
                { recordSuccess: false },
            );
            const twoFactor = await this.startTwoFactorAuthentication(
                req,
                account,
                Boolean(body.remember),
            );

            res.status(200).json({ data: twoFactor });
        } catch (error) {
            next(this.mapAuthError(error));
        }
    };

    verify: ValidatedBodyHandler<VerifyTwoFactorInput> = async (req, res, next) => {
        try {
            const pending = req.session.pendingTwoFactor;
            if (!pending) {
                next(
                    new ApiError(
                        401,
                        "TWO_FACTOR_REQUIRED",
                        "No pending two-factor authentication session",
                    ),
                );
                return;
            }

            const { code } = req.body;
            if (pending.attempts >= 5) {
                delete req.session.pendingTwoFactor;
                await this.saveSession(req);
                next(new ApiError(401, "TOO_MANY_ATTEMPTS", "Too many verification attempts"));
                return;
            }

            const valid = await this.verifyTwoFactorCode(pending.email, code);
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

            await this.startSession(req, account, pending.remember);
            await login.recordSuccessfulLogin(account.id);
            res.status(200).json({ data: { user: toAuthenticatedUserDto(account) } });
        } catch (error) {
            next(this.mapAuthError(error));
        }
    };

    resend: RequestHandler = async (req, res, next) => {
        try {
            const pending = req.session.pendingTwoFactor;
            if (!pending) {
                next(
                    new ApiError(
                        401,
                        "TWO_FACTOR_REQUIRED",
                        "No pending two-factor authentication session",
                    ),
                );
                return;
            }

            await this.getTwoFactorSender().sendTwoFactorCode(pending.email);
            res.status(200).json({
                data: {
                    message: "Verification code resent",
                    maskedEmail: this.maskEmail(pending.email),
                },
            });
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

        res.status(200).json({ data: { user: toPublicUser(account) } });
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

    private async startPendingTwoFactorSession(
        req: Parameters<RequestHandler>[0],
        account: Account,
        remember: boolean,
    ): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            req.session.regenerate((error) => (error ? reject(error) : resolve()));
        });

        req.session.pendingTwoFactor = {
            userId: account.id,
            email: account.email,
            username: account.username,
            role: account.role,
            remember,
            attempts: 0,
        };

        await new Promise<void>((resolve, reject) => {
            req.session.save((error) => (error ? reject(error) : resolve()));
        });
    }

    private async startSession(
        req: Parameters<RequestHandler>[0],
        account: Account,
        remember = false,
    ): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            req.session.regenerate((error) => (error ? reject(error) : resolve()));
        });

        req.session.user = {
            id: account.id,
            role: account.role,
        };
        if (remember && req.session.cookie) {
            req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE_MS;
        }

        await this.saveSession(req);
    }

    private async saveSession(req: Parameters<RequestHandler>[0]): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            req.session.save((error) => (error ? reject(error) : resolve()));
        });
    }

    private getTwoFactorSender() {
        return this.services.twoFactor ?? new TwoFactorService();
    }

    private async startTwoFactorAuthentication(
        req: Parameters<RequestHandler>[0],
        account: Account,
        remember: boolean,
    ): Promise<{ requiresTwoFactor: true; maskedEmail: string }> {
        await this.getTwoFactorSender().sendTwoFactorCode(account.email);
        await this.startPendingTwoFactorSession(req, account, remember);
        return { requiresTwoFactor: true, maskedEmail: this.maskEmail(account.email) };
    }

    private async verifyTwoFactorCode(email: string, code: string): Promise<boolean> {
        try {
            const verifier = this.services.twoFactor?.verifyTwoFactorCode;
            if (verifier) {
                return await verifier.call(this.services.twoFactor, email, code);
            }
            return await new TwoFactorService().verifyTwoFactorCode(email, code);
        } catch (error) {
            if (
                error instanceof Error &&
                (error.message === "No 2FA code found for this user" ||
                    error.message === "2FA code has expired" ||
                    error.message === "2FA code has already been used")
            ) {
                return false;
            }
            throw error;
        }
    }

    private maskEmail(email: string): string {
        const [localPart, domain] = email.split("@");
        if (!localPart || !domain) {
            return "***";
        }
        return `${localPart.charAt(0)}···@${domain}`;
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
