import type { Request, RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "../../middlewares/errors.ts";
import type { CheckoutInput } from "../../shared/schemas/transaction.schema.ts";
import { toOrderDto } from "../../mappers/checkout.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import {
    TransactionService,
    type TransactionServiceContract,
} from "../../services/checkout/TransactionService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

const listQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

export class TransactionController {
    private service?: TransactionServiceContract;

    constructor(service?: TransactionServiceContract) {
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
            const result = await this.getService().listUserTransactions(
                this.userId(req),
                query.data,
            );
            res.status(200).json({
                data: { transactions: result.transactions.map(toOrderDto), total: result.total },
            });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const purchase = await this.getService().getUserTransaction(
                this.userId(req),
                parseIdParam(req.params.transactionId, "Transaction ID"),
            );
            res.status(200).json({ data: toOrderDto(purchase) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    checkout: ValidatedBodyHandler<CheckoutInput> = async (req, res, next) => {
        try {
            const purchase = await this.getService().checkout(this.userId(req), req.body);
            res.status(201).json({ data: toOrderDto(purchase) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): TransactionServiceContract {
        this.service ??= new TransactionService();
        return this.service;
    }
}
