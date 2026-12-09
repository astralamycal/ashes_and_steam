import type { RequestHandler } from "express";
import type { LoginInput } from "../services/auth/LoginService.ts";
import type { UserInput } from "../services/auth/RegisterService.ts";
import type {
    LoginInput as LoginRequestInput,
    RegisterInput,
    VerifyTwoFactorInput,
} from "../shared/schemas/auth.schema.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import { toAuthenticatedUserDto, toPublicUser } from "../mappers/toDto.ts";
import type { AuthenticatedRole } from "../middlewares/auth.ts";
import { ApiError } from "../middlewares/errors.ts";
import { TwoFactorService } from "../services/auth/TwoFactorService.ts";

interface Account {
    id: number;
    username: string;
    email: string;
    role: AuthenticatedRole;
}

const REMEMBER_ME_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export class TwoFactorDeliveryError extends ApiError {
    constructor(cause?: unknown) {
        super(
            503,
            "TWO_FACTOR_DELIVERY_FAILED",
            "Le code de vérification n'a pas pu être envoyé",
            undefined,
            cause,
        );
        this.name = "TwoFactorDeliveryError";
    }
}

export interface AuthControllerServices {
    register?: {
        saveUserToDb(input: UserInput): Promise<Account>;
        deleteUser?(id: number): Promise<void>;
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
        isVerificationLocked?(email: string): boolean;
    };
}

export class AuthController {
    constructor(private readonly services: AuthControllerServices = {}) {}

    register: ValidatedBodyHandler<RegisterInput> = async (req, res, next) => {
        try {
            const register = this.services.register;
            if (!register)
                throw new ApiError(
                    500,
                    "INTERNAL_SERVER_ERROR",
                    "Registration service is unavailable",
                );
            const account = await register.saveUserToDb(req.body);
            try {
                await this.sendTwoFactorCode(account.email);
            } catch (error) {
                if (register.deleteUser) {
                    try {
                        await register.deleteUser(account.id);
                    } catch (rollbackError) {
                        console.error(
                            "Failed to roll back account after 2FA delivery failure",
                            rollbackError,
                        );
                    }
                }
                throw error;
            }
            await this.startPendingTwoFactorSession(req, account, false);
            res.status(201).json({
                data: { requiresTwoFactor: true, maskedEmail: this.maskEmail(account.email) },
            });
        } catch (error) {
            next(error);
        }
    };

    login: ValidatedBodyHandler<LoginRequestInput> = async (req, res, next) => {
        try {
            const body = req.body;
            const login = this.services.login;
            if (!login)
                throw new ApiError(500, "INTERNAL_SERVER_ERROR", "Login service is unavailable");
            const account = await login.validateUser(
                {
                    email: body.email,
                    password: body.password,
                },
                { recordSuccess: false },
            );
            await this.sendTwoFactorCode(account.email);
            await this.startPendingTwoFactorSession(req, account, Boolean(body.remember));

            res.status(200).json({
                data: { requiresTwoFactor: true, maskedEmail: this.maskEmail(account.email) },
            });
        } catch (error) {
            next(error);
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
            if (this.isTwoFactorVerificationLocked(pending.email)) {
                delete req.session.pendingTwoFactor;
                await this.saveSession(req);
                next(new ApiError(401, "TOO_MANY_ATTEMPTS", "Too many verification attempts"));
                return;
            }

            const valid = await this.verifyTwoFactorCode(pending.email, code);
            if (!valid) {
                const login = this.services.login;
                if (!login) {
                    throw new ApiError(
                        500,
                        "INTERNAL_SERVER_ERROR",
                        "Login service is unavailable",
                    );
                }
                await login.recordRejectedTwoFactorCode(pending.userId);
                const attemptsExhausted = this.isTwoFactorVerificationLocked(pending.email);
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

            const login = this.services.login;
            if (!login) {
                throw new ApiError(500, "INTERNAL_SERVER_ERROR", "Login service is unavailable");
            }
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
            next(error);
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

            await this.sendTwoFactorCode(pending.email);
            res.status(200).json({
                data: {
                    message: "Verification code resent",
                    maskedEmail: this.maskEmail(pending.email),
                },
            });
        } catch (error) {
            next(error);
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

    private async sendTwoFactorCode(email: string): Promise<void> {
        try {
            await this.getTwoFactorSender().sendTwoFactorCode(email);
        } catch (error) {
            if (error instanceof TwoFactorDeliveryError) {
                throw error;
            }
            throw new TwoFactorDeliveryError(error);
        }
    }

    private async verifyTwoFactorCode(email: string, code: string): Promise<boolean> {
        const verifier = this.services.twoFactor?.verifyTwoFactorCode;
        if (verifier) {
            return await verifier.call(this.services.twoFactor, email, code);
        }
        return await new TwoFactorService().verifyTwoFactorCode(email, code);
    }

    private maskEmail(email: string): string {
        const [localPart, domain] = email.split("@");
        if (!localPart || !domain) {
            return "***";
        }
        return `${localPart.charAt(0)}···@${domain}`;
    }

    private isTwoFactorVerificationLocked(email: string): boolean {
        const service = this.getTwoFactorSender();
        return service.isVerificationLocked?.(email) ?? false;
    }
}
