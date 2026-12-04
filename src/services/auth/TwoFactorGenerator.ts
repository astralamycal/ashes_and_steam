//generate 6digits code send code to email, hash code to store in db, return code to user to verify

import { createHmac } from "node:crypto";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import { MailService } from "../mailer/MailService.ts";

export class TwoFactorGenerator {
    private static readonly expirationTime = 5 * 60 * 1000;

    constructor(
        private readonly mailer: Pick<MailService, "sendMail"> = new MailService(),
    ) {}

    async generateCode(): Promise<string> {
        const values = new Uint32Array(1);
        crypto.getRandomValues(values);
        const code = (values[0] % 1_000_000).toString().padStart(6, "0");
        return code;
    }

    hashCode(code: string): string {
        const key = process.env.TWO_FACTOR_HMAC_SECRET;
        if (!key) {
            throw new Error("TWO_FACTOR_HMAC_SECRET is not set");
        }

        return createHmac("sha256", key).update(code).digest("hex");
    }

    //mock send code to email
    async sendCodeToEmail(email: string, code: string): Promise<void> {
        await this.mailer.sendMail(
            email,
            "Your Ashes & Steam verification code",
            `Your verification code is ${code}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
            `<p>Your verification code is <strong>${code}</strong>.</p><p>It expires in 5 minutes. If you did not request this code, you can ignore this email.</p>`,
        );
    }

    async saveCodeToDatabase(email: string, code: string): Promise<void> {
        const prisma = getPrismaClient();
        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (!user) {
            throw new Error("Cannot save a 2FA code for an unknown email");
        }

        await prisma.twoFactorAuth.create({
            data: {
                user_id: user.id,
                codeHash: this.hashCode(code),
                expiration: new Date(Date.now() + TwoFactorGenerator.expirationTime),
            },
        });
    }
}
