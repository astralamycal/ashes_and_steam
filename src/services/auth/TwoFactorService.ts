import { timingSafeEqual } from "node:crypto";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { TwoFactorGenerator } from "./TwoFactorGenerator.ts";
import { ApiError } from "../../middlewares/errors.ts";

interface AttemptWindow {
    attempts: number;
    expiresAt: number;
}

export class TwoFactorCodeUnavailableError extends ApiError {
    constructor(message: string) {
        super(401, "INVALID_TWO_FACTOR_CODE", "The verification code is invalid or expired");
        this.name = "TwoFactorCodeUnavailableError";
    }
}

export class TwoFactorService {
    private static readonly maxAttempts = 5;
    private static readonly attemptWindowMs = 5 * 60 * 1000;
    private static readonly maxTrackedEmails = 10_000;
    private static readonly attemptsByEmail = new Map<string, AttemptWindow>();

    constructor(
        private readonly db = getPrismaClient(),
        private readonly generator = new TwoFactorGenerator(),
    ) {}

    async getTwoFactorCodeForUser(email: string): Promise<string> {
        const code = await this.findUsableCode(email);
        return code.codeHash;
    }

    async markTwoFactorCodeAsUsed(email: string): Promise<void> {
        const code = await this.findUsableCode(email);

        await this.db.twoFactorAuth.update({
            where: { id: code.id },
            data: { usedAt: new Date() },
        });
    }

    async verifyTwoFactorCode(email: string, value: string): Promise<boolean> {
        const attemptKey = email.trim().toLowerCase();
        if (!this.canAttempt(attemptKey)) {
            return false;
        }

        if (!/^\d{6}$/.test(value)) {
            this.recordFailedAttempt(attemptKey);
            return false;
        }

        let code: Awaited<ReturnType<TwoFactorService["findUsableCode"]>>;
        try {
            code = await this.findUsableCode(email);
        } catch (error) {
            if (error instanceof TwoFactorCodeUnavailableError) {
                this.recordFailedAttempt(attemptKey);
                return false;
            }
            throw error;
        }
        const expectedHash = Buffer.from(code.codeHash, "hex");
        const suppliedHash = Buffer.from(this.generator.hashCode(value), "hex");

        if (
            expectedHash.length !== suppliedHash.length ||
            !timingSafeEqual(expectedHash, suppliedHash)
        ) {
            this.recordFailedAttempt(attemptKey);
            return false;
        }

        const result = await this.db.twoFactorAuth.updateMany({
            where: {
                id: code.id,
                usedAt: null,
                expiration: { gt: new Date() },
            },
            data: { usedAt: new Date(), enabled: true },
        });

        if (result.count === 1) {
            TwoFactorService.attemptsByEmail.delete(attemptKey);
        }

        return result.count === 1;
    }

    async sendTwoFactorCode(email: string): Promise<void> {
        const code = await this.generator.generateCode();
        await this.generator.saveCodeToDatabase(email, code);
        await this.generator.sendCodeToEmail(email, code);
        TwoFactorService.attemptsByEmail.delete(email.trim().toLowerCase());
    }

    private canAttempt(email: string): boolean {
        const window = TwoFactorService.attemptsByEmail.get(email);
        if (!window) {
            return true;
        }

        if (window.expiresAt <= Date.now()) {
            TwoFactorService.attemptsByEmail.delete(email);
            return true;
        }

        return window.attempts < TwoFactorService.maxAttempts;
    }

    private recordFailedAttempt(email: string): void {
        const now = Date.now();
        let window = TwoFactorService.attemptsByEmail.get(email);

        if (!window || window.expiresAt <= now) {
            window = { attempts: 0, expiresAt: now + TwoFactorService.attemptWindowMs };
        }

        window.attempts += 1;
        TwoFactorService.attemptsByEmail.delete(email);
        if (TwoFactorService.attemptsByEmail.size >= TwoFactorService.maxTrackedEmails) {
            const oldestEmail = TwoFactorService.attemptsByEmail.keys().next().value;
            if (oldestEmail !== undefined) {
                TwoFactorService.attemptsByEmail.delete(oldestEmail);
            }
        }
        TwoFactorService.attemptsByEmail.set(email, window);
    }

    private async findUsableCode(email: string) {
        const code = await this.db.twoFactorAuth.findFirst({
            where: { user: { email } },
            orderBy: { expiration: "desc" },
        });

        if (!code) {
            throw new TwoFactorCodeUnavailableError("No 2FA code found for this user");
        }
        if (code.expiration.getTime() < Date.now()) {
            throw new TwoFactorCodeUnavailableError("2FA code has expired");
        }
        if (code.usedAt) {
            throw new TwoFactorCodeUnavailableError("2FA code has already been used");
        }

        return code;
    }

    isVerificationLocked(email: string): boolean {
        const attemptKey = email.trim().toLowerCase();
        const window = TwoFactorService.attemptsByEmail.get(attemptKey);
        if (!window) {
            return false;
        }

        if (window.expiresAt <= Date.now()) {
            TwoFactorService.attemptsByEmail.delete(attemptKey);
            return false;
        }

        return window.attempts >= TwoFactorService.maxAttempts;
    }
}
