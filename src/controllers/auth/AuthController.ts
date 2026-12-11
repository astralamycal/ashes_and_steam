import type { RequestHandler } from "express";
import type {
    LoginInput as LoginRequestInput,
    RegisterInput,
    VerifyTwoFactorInput,
} from "../../shared/schemas/auth.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { toAuthenticatedUserDto, toPublicUser } from "../../mappers/user.mapper.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { TwoFactorService } from "../../services/auth/TwoFactorService.ts";
import { maskEmail } from "../../utils/maskEmail.ts";
import type { AuthControllerServices } from "./auth.types.ts";
import { saveSession, startPendingTwoFactorSession, startSession } from "./authSession.ts";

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
            await startPendingTwoFactorSession(req, account, false);
            res.status(201).json({
                data: { requiresTwoFactor: true, maskedEmail: maskEmail(account.email) },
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
            await startPendingTwoFactorSession(req, account, Boolean(body.remember));

            res.status(200).json({
                data: { requiresTwoFactor: true, maskedEmail: maskEmail(account.email) },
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
                await saveSession(req);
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
                await saveSession(req);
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
                await saveSession(req);
                next(new ApiError(401, "UNAUTHENTICATED", "The account is no longer available"));
                return;
            }

            await startSession(req, account, pending.remember);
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
                    maskedEmail: maskEmail(pending.email),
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

    private isTwoFactorVerificationLocked(email: string): boolean {
        const service = this.getTwoFactorSender();
        return service.isVerificationLocked?.(email) ?? false;
    }
}
