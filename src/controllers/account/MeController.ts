import type { Request, RequestHandler } from "express";
import { ApiError } from "../../middlewares/errors.ts";
import {
    exportMeQuerySchema,
    type DeleteMeInput,
    type UpdateMeInput,
} from "../../shared/schemas/me.schema.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { toMeProfileDto } from "../../mappers/account.mapper.ts";
import { MeService, type MeServiceContract } from "../../services/account/MeService.ts";
import { mapServiceError } from "../requestHelpers.ts";

export class MeController {
    private service?: MeServiceContract;

    constructor(service?: MeServiceContract) {
        this.service = service;
    }

    get: RequestHandler = async (req, res, next) => {
        try {
            const profile = await this.getService().getProfile(this.userId(req));
            res.status(200).json({ data: toMeProfileDto(profile) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    sendCode: RequestHandler = async (req, res, next) => {
        try {
            const result = await this.getService().requestTwoFactorCode(this.userId(req));
            res.status(200).json({ data: result });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateMeInput> = async (req, res, next) => {
        try {
            const profile = await this.getService().updateProfile(this.userId(req), req.body);
            res.status(200).json({ data: toMeProfileDto(profile) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    exportData: RequestHandler = async (req, res, next) => {
        try {
            const rawCode = req.query.code ?? req.header("x-2fa-code");
            const parsedQuery = exportMeQuerySchema.safeParse(
                rawCode === undefined ? {} : { code: rawCode },
            );
            if (!parsedQuery.success) {
                next(
                    new ApiError(
                        400,
                        "VALIDATION_ERROR",
                        "Query validation failed",
                        parsedQuery.error.issues.map((issue) => ({
                            field: issue.path.join(".") || "query",
                            message: issue.message,
                        })),
                    ),
                );
                return;
            }

            const exported = await this.getService().exportData(
                this.userId(req),
                parsedQuery.data.code,
            );
            res.status(200).json({ data: exported });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    remove: ValidatedBodyHandler<DeleteMeInput> = async (req, res, next) => {
        try {
            const { code } = req.body;
            const result = await this.getService().deleteAccount(this.userId(req), code);

            await new Promise<void>((resolve, reject) => {
                req.session.destroy((error) => (error ? reject(error) : resolve()));
            });

            res.clearCookie("ashes.sid", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });
            res.status(200).json({ data: result });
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

    private getService(): MeServiceContract {
        this.service ??= new MeService();
        return this.service;
    }
}
