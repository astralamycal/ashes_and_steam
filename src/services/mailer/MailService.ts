import nodemailer from "nodemailer";

interface MailTransport {
    verify(): Promise<unknown>;
    sendMail(message: {
        from: string;
        to: string;
        subject: string;
        text: string;
        html: string;
    }): Promise<unknown>;
}

export class MailService {
    private transport?: MailTransport;

    async testConnection(): Promise<void> {
        await this.getTransport().verify();
    }

    async sendMail(to: string, subject: string, text: string, html = text): Promise<void> {
        await this.getTransport().sendMail({
            from: process.env.SMTP_FROM ?? process.env.SMTP_USER!,
            to,
            subject,
            text,
            html,
        });
    }

    private getTransport(): MailTransport {
        if (this.transport) {
            return this.transport;
        }

        const host = process.env.SMTP_HOST;
        const user = process.env.SMTP_USER;
        const pass = process.env.SMTP_PASS;
        const port = Number(process.env.SMTP_PORT ?? 587);

        if (!host || !user || !pass) {
            throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASS must be configured");
        }
        if (!Number.isInteger(port) || port < 1 || port > 65_535) {
            throw new Error("SMTP_PORT must be a valid TCP port");
        }

        this.transport = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
        });

        return this.transport;
    }
}
