import type { ContactInput } from "../../shared/schemas/contact.schema.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import { MailService } from "../mailer/MailService.ts";

export interface ContactServiceContract {
    sendContactMessage(input: ContactInput): Promise<{ message: string }>;
}

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function stripLineBreaks(value: string): string {
    return value.replace(/[\r\n]+/g, " ").trim();
}

export class ContactService implements ContactServiceContract {
    constructor(private readonly mailer: Pick<MailService, "sendMail"> = new MailService()) {}

    async sendContactMessage(input: ContactInput): Promise<{ message: string }> {
        const destination =
            process.env.CONTACT_EMAIL ?? process.env.SMTP_FROM ?? process.env.SMTP_USER;
        if (!destination) {
            throw new ApiServiceError(
                500,
                "CONTACT_UNAVAILABLE",
                "Contact recipient is not configured",
            );
        }

        const safeName = stripLineBreaks(input.name);
        const safeEmail = stripLineBreaks(input.email);
        const subject = `[Ashes & Steam Contact] ${safeName}`;
        const text = `From: ${safeName} <${safeEmail}>\n\n${input.message}`;
        const html = [
            `<p><strong>From:</strong> ${escapeHtml(safeName)} &lt;${escapeHtml(safeEmail)}&gt;</p>`,
            `<p>${escapeHtml(input.message).replaceAll("\n", "<br>")}</p>`,
        ].join("");

        await this.mailer.sendMail(destination, subject, text, html);
        return { message: "Contact message sent" };
    }
}
