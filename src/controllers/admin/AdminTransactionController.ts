import type { RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "../../middlewares/errors.ts";
import { toAdminOrderDto } from "../../mappers/checkout.mapper.ts";
import {
    AdminTransactionService,
    type AdminTransactionServiceContract,
} from "../../services/admin/AdminTransactionService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

const listQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

export class AdminTransactionController {
    private service?: AdminTransactionServiceContract;

    constructor(service?: AdminTransactionServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            const query = listQuerySchema.safeParse(req.query);
            if (!query.success) {
                next(
                    new ApiError(
                        400,
                        "VALIDATION_ERROR",
                        "Query validation failed",
                        query.error.issues.map((issue) => ({
                            field: issue.path.join(".") || "query",
                            message: issue.message,
                        })),
                    ),
                );
                return;
            }
            const result = await this.getService().listTransactions(query.data);
            res.status(200).json({
                data: {
                    transactions: result.transactions.map(toAdminOrderDto),
                    total: result.total,
                },
            });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    stats: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().getStats() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const transaction = await this.getService().getTransaction(
                parseIdParam(req.params.transactionId, "Transaction ID"),
            );
            res.status(200).json({ data: toAdminOrderDto(transaction) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): AdminTransactionServiceContract {
        this.service ??= new AdminTransactionService();
        return this.service;
    }
}
