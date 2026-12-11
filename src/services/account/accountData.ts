import type { getPrismaClient } from "../../utils/PrismaClient.ts";
import {
    toExportEntryDto,
    toExportLogDto,
    toExportMessageDto,
    toExportOrderDto,
    toLikedProductDto,
    toReceivedMessageDto,
    toUserVoteDto,
} from "../../mappers/account.mapper.ts";
import { ApiServiceError } from "../ApiServiceError.ts";
import type { MeExportData, MeProfile } from "./MeService.ts";

type AccountDatabase = ReturnType<typeof getPrismaClient>;

// RGPD : tout ce que la base garde sur le compte, en une seule réponse.
export async function collectAccountData(
    db: AccountDatabase,
    userId: number,
    profile: MeProfile,
): Promise<MeExportData> {
    const [entries, transactions, votes, likedProducts, sentMessages, receivedMessages, logs] =
        await Promise.all([
            db.entry.findMany({
                where: { userId },
                orderBy: { date: "desc" },
                select: { id: true, eventId: true, notes: true, date: true, shift: true },
            }),
            db.transaction.findMany({
                where: { user_id: userId },
                orderBy: { date: "desc" },
                select: {
                    id: true,
                    total_price: true,
                    discountAmount: true,
                    status: true,
                    date: true,
                    products: {
                        select: {
                            product_id: true,
                            quantity: true,
                            unitPrice: true,
                            product: { select: { name: true } },
                        },
                    },
                },
            }),
            db.vote.findMany({
                where: { user_id: userId },
                select: { id: true, decree_id: true, vote: true },
            }),
            db.productLike.findMany({
                where: { user_id: userId },
                select: {
                    product_id: true,
                    product: { select: { name: true } },
                },
            }),
            db.message.findMany({
                where: { sender_id: userId },
                orderBy: { created_at: "desc" },
                select: { id: true, receiver_id: true, content: true, created_at: true },
            }),
            db.message.findMany({
                where: { receiver_id: userId },
                orderBy: { created_at: "desc" },
                select: { id: true, sender_id: true, content: true, created_at: true },
            }),
            db.log.findMany({
                where: { user_id: userId },
                orderBy: { created_at: "desc" },
                select: {
                    id: true,
                    type: true,
                    category: true,
                    message: true,
                    created_at: true,
                },
            }),
        ]);

    return {
        exportedAt: new Date().toISOString(),
        profile,
        entries: entries.map(toExportEntryDto),
        transactions: transactions.map(toExportOrderDto),
        votes: votes.map(toUserVoteDto),
        likedProducts: likedProducts.map((item) =>
            toLikedProductDto({
                productId: item.product_id,
                name: item.product.name,
            }),
        ),
        messages: {
            sent: sentMessages.map(toExportMessageDto),
            received: receivedMessages.map(toReceivedMessageDto),
        },
        logs: logs.map(toExportLogDto),
    };
}

// Suppression réelle (pas d'anonymisation) : achats, votes, décrets, notes et messages partent avec le compte.
export async function deleteAccountData(db: AccountDatabase, userId: number): Promise<void> {
    await db.$transaction(
        async (transaction) => {
            const current = await transaction.user.findUnique({
                where: { id: userId },
                select: { id: true, role: true },
            });
            if (!current) {
                throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
            }
            if (current.role === "Admin") {
                const adminCount = await transaction.user.count({ where: { role: "Admin" } });
                if (adminCount <= 1) {
                    throw new ApiServiceError(
                        409,
                        "LAST_ADMIN_REQUIRED",
                        "The last administrator cannot delete their account",
                    );
                }
            }

            await transaction.productTransaction.deleteMany({
                where: { transaction: { user_id: userId } },
            });
            await transaction.transaction.deleteMany({ where: { user_id: userId } });
            await transaction.vote.deleteMany({
                where: { OR: [{ user_id: userId }, { decree: { creator_id: userId } }] },
            });
            await transaction.decree.deleteMany({ where: { creator_id: userId } });
            await transaction.entry.deleteMany({ where: { userId } });
            await transaction.message.deleteMany({
                where: { OR: [{ sender_id: userId }, { receiver_id: userId }] },
            });
            await transaction.user.delete({ where: { id: userId } });
        },
        { isolationLevel: "Serializable" },
    );
}
