import type { ContactInput } from "../../shared/schemas/contact.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import {
    ContactService,
    type ContactServiceContract,
} from "../../services/colony/ContactService.ts";
import { mapServiceError } from "../requestHelpers.ts";

export class ContactController {
    private service?: ContactServiceContract;

    constructor(service?: ContactServiceContract) {
        this.service = service;
    }

    send: ValidatedBodyHandler<ContactInput> = async (req, res, next) => {
        try {
            const result = await this.getService().sendContactMessage(req.body);
            res.status(200).json({ data: result });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): ContactServiceContract {
        this.service ??= new ContactService();
        return this.service;
    }
}
