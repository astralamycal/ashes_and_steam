import { Prisma } from "../../../generated/prisma/client.ts";
import { getPrismaClient } from "../../utils/PrismaClient.ts";
import type { CreateMessageInput } from "../../shared/schemas/message.schema.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { toMessageDto } from "../../mappers/colony.mapper.ts";
import { broadcast } from "../ws/Connection.ts";

const messageSelect = {
    id: true,
    content: true,
    sender_id: true,
    receiver_id: true,
    created_at: true,
    sender: { select: { id: true, username: true } },
    receiver: { select: { id: true, username: true } },
} as const;

type MessageRecord = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

interface MessageDatabase {
    message: {
        findMany(args: {
            where?: { id: { lt: number } };
            orderBy: { id: "desc" };
            skip: number;
            take: number;
            select: typeof messageSelect;
        }): Promise<MessageRecord[]>;
        count(): Promise<number>;
        create(args: {
            data: {
                content: string;
                sender_id: number;
                receiver_id: number | null;
            };
            select: typeof messageSelect;
        }): Promise<MessageRecord>;
    };
    user: {
        findUnique(args: {
            where: { id: number };
            select: { id: true };
        }): Promise<{ id: number } | null>;
    };
}

export interface MessageServiceContract {
    getMessages(options?: {
        offset: number;
        limit: number;
        before?: number;
    }): Promise<{ messages: MessageRecord[]; total: number }>;
    createMessage(senderId: number, input: CreateMessageInput): Promise<MessageRecord>;
}

export { ApiError as MessageServiceError };

export class MessageService implements MessageServiceContract {
    constructor(
        private readonly db: MessageDatabase = getPrismaClient(),
        private readonly notify: typeof broadcast = broadcast,
    ) {}

    async getMessages(
        options: { offset: number; limit: number; before?: number } = { offset: 0, limit: 50 },
    ): Promise<{ messages: MessageRecord[]; total: number }> {
        const where = options.before === undefined ? undefined : { id: { lt: options.before } };
        const [messages, total] = await Promise.all([
            this.db.message.findMany({
                ...(where ? { where } : {}),
                orderBy: { id: "desc" },
                skip: options.offset,
                take: options.limit,
                select: messageSelect,
            }),
            this.db.message.count(),
        ]);
        return { messages, total };
    }

    async createMessage(senderId: number, input: CreateMessageInput): Promise<MessageRecord> {
        const receiverId = input.receiverId ?? null;

        if (receiverId !== null) {
            const receiver = await this.db.user.findUnique({
                where: { id: receiverId },
                select: { id: true },
            });
            if (!receiver) {
                throw new ApiError(404, "USER_NOT_FOUND", "Recipient does not exist");
            }
        }

        const message = await this.db.message.create({
            data: {
                content: input.content,
                sender_id: senderId,
                receiver_id: receiverId,
            },
            select: messageSelect,
        });

        try {
            this.notify("staff", "message", toMessageDto(message));
        } catch (error) {
            console.error("Failed to broadcast staff message", error);
        }

        return message;
    }
}
