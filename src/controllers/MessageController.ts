import type { Request, RequestHandler } from "express";
import { paginationQuerySchema } from "../shared/schemas/common.schema.ts";
import type { CreateMessageInput } from "../shared/schemas/message.schema.ts";
import { toMessageDto } from "../mappers/toDto.ts";
import type { ValidatedBodyHandler } from "../middlewares/validateBody.ts";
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
            const result = await this.getService().getMessages(query);
            res.status(200).json({
                data: { messages: result.messages.map(toMessageDto), total: result.total },
            });
        } catch (error) {
            next(this.mapError(error));
        }
    };

    create: ValidatedBodyHandler<CreateMessageInput> = async (req, res, next) => {
        try {
            const message = await this.getService().createMessage(this.userId(req), req.body);
            res.status(201).json({ data: toMessageDto(message) });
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
