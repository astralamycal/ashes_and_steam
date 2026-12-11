import type { Request, RequestHandler } from "express";
import {
    listMessagesQuerySchema,
    type CreateMessageInput,
} from "../../shared/schemas/message.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { ApiError } from "../../middlewares/errors.ts";
import {
    MessageService,
    type MessageServiceContract,
} from "../../services/colony/MessageService.ts";
import { toMessageDto } from "../../mappers/colony.mapper.ts";
import { parseQuery } from "../requestHelpers.ts";

export class MessageController {
    private service?: MessageServiceContract;

    constructor(service?: MessageServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (req, res, next) => {
        try {
            const query = parseQuery(listMessagesQuerySchema, req.query);
            const result = await this.getService().getMessages(query);
            res.status(200).json({
                data: { messages: result.messages.map(toMessageDto), total: result.total },
            });
        } catch (error) {
            next(error);
        }
    };

    create: ValidatedBodyHandler<CreateMessageInput> = async (req, res, next) => {
        try {
            const message = await this.getService().createMessage(this.userId(req), req.body);
            res.status(201).json({ data: toMessageDto(message) });
        } catch (error) {
            next(error);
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
}
