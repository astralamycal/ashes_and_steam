import type { Request, RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "../middlewares/errors.ts";
import type { CheckoutInput } from "../models/transaction.schema.ts";
import {
    TransactionService,
    type TransactionServiceContract,
} from "../services/TransactionService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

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
            res.status(200).json({
                data: await this.getService().listUserTransactions(this.userId(req), query.data),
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
            res.status(200).json({ data: purchase });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    checkout: RequestHandler = async (req, res, next) => {
        try {
            const purchase = await this.getService().checkout(
                this.userId(req),
                req.body as CheckoutInput,
            );
            res.status(201).json({ data: purchase });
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
