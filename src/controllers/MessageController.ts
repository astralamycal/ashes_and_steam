import type { Request, RequestHandler } from "express";
import { paginationQuerySchema } from "../models/common.schema.ts";
import type { CreateMessageInput } from "../models/message.schema.ts";
import { ApiError } from "../middlewares/errors.ts";
import {
    MessageService,
    MessageServiceError,
    type MessageServiceContract,
} from "../services/MessageService.ts";
import { parseQuery } from "./HelperController.ts";

export class MessageController {
    private service?: MessageServiceContract;

    constructor(service?: MessageServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (req, res, next) => {
        try {
            const query = parseQuery(paginationQuerySchema, req.query);
            res.status(200).json({ data: await this.getService().getMessages(query) });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const message = await this.getService().createMessage(
                this.userId(req),
                req.body as CreateMessageInput,
            );
            res.status(201).json({ data: message });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): MessageServiceContract {
        this.service ??= new MessageService();
        return this.service;
    }

    private mapError(error: unknown): unknown {
        if (error instanceof MessageServiceError) {
            return new ApiError(error.status, error.code, error.message);
        }
        return error;
    }
}
