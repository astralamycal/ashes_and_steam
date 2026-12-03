import type { Request, RequestHandler } from "express";
import type { CreateMessageInput } from "../models/message.schema.ts";
import { ApiError } from "../middlewares/errors.ts";
import {
    MessageService,
    MessageServiceError,
    type MessageServiceContract,
} from "../services/MessageService.ts";

export class MessageController {
    private service?: MessageServiceContract;

    constructor(service?: MessageServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().getMessages() });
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
