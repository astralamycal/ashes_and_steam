import assert from "node:assert/strict";
import { test } from "node:test";
import { ContactService } from "../src/services/colony/ContactService.ts";

test("contact service escapes HTML and strips header line breaks", async () => {
    const previousContact = process.env.CONTACT_EMAIL;
    process.env.CONTACT_EMAIL = "colony@example.test";
    let sentArgs: [string, string, string, string?] | undefined;

    try {
        const service = new ContactService({
            sendMail: async (...args) => {
                sentArgs = args;
            },
        });

        const result = await service.sendContactMessage({
            name: "Robin\r\nBcc: evil@example.test",
            email: "robin@example.test",
            message: '<script>alert("xss")</script>\nHello & welcome',
        });

        assert.deepEqual(result, { message: "Contact message sent" });
        assert.ok(sentArgs);
        assert.equal(sentArgs[0], "colony@example.test");
        assert.equal(sentArgs[1], "[Ashes & Steam Contact] Robin Bcc: evil@example.test");
        assert.match(
            sentArgs[3] ?? "",
            /&lt;script&gt;alert\(&quot;xss&quot;\)&lt;\/script&gt;<br>Hello &amp; welcome/,
        );
    } finally {
        if (previousContact === undefined) {
            delete process.env.CONTACT_EMAIL;
        } else {
            process.env.CONTACT_EMAIL = previousContact;
        }
    }
});
