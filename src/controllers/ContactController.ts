import type { RequestHandler } from "express";
import type { ContactInput } from "../models/contact.schema.ts";
import { ContactService, type ContactServiceContract } from "../services/ContactService.ts";
import { mapServiceError } from "./HelperController.ts";

export class ContactController {
    private service?: ContactServiceContract;

    constructor(service?: ContactServiceContract) {
        this.service = service;
    }

    send: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().sendContactMessage(req.body as ContactInput);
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
