import type { Request, RequestHandler } from "express";
import { z } from "zod";
import { Roles } from "../../../generated/prisma/enums.ts";
import { ApiError } from "../../middlewares/errors.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import {
    type CreateAdminUserInput,
    type UpdateAdminUserInput,
} from "../../shared/schemas/adminUser.schema.ts";
import { toAdminUserDto } from "../../mappers/user.mapper.ts";
import {
    AdminUserService,
    type AdminUserServiceContract,
} from "../../services/admin/AdminUserService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

const listUsersQuerySchema = z
    .object({
        limit: z.coerce.number().int().min(1).max(100).default(50),
        offset: z.coerce.number().int().min(0).default(0),
        role: z.enum(Roles).optional(),
    })
    .strict();

export class AdminUserController {
    private service?: AdminUserServiceContract;

    constructor(service?: AdminUserServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            const query = listUsersQuerySchema.safeParse(req.query);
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
            const result = await this.getService().listUsers(query.data);
            res.status(200).json({
                data: { users: result.users.map(toAdminUserDto), total: result.total },
            });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    get: RequestHandler = async (req, res, next) => {
        try {
            const user = await this.getService().getUser(
                parseIdParam(req.params.userId, "User ID"),
            );
            res.status(200).json({ data: toAdminUserDto(user) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateAdminUserInput> = async (req, res, next) => {
        try {
            const user = await this.getService().createUser(req.body);
            res.status(201).json({ data: toAdminUserDto(user) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateAdminUserInput> = async (req, res, next) => {
        try {
            const user = await this.getService().updateUser(
                this.userId(req),
                parseIdParam(req.params.userId, "User ID"),
                req.body,
            );
            res.status(200).json({ data: toAdminUserDto(user) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const user = await this.getService().deleteUser(
                this.userId(req),
                parseIdParam(req.params.userId, "User ID"),
            );
            res.status(200).json({ data: toAdminUserDto(user) });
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

    private getService(): AdminUserServiceContract {
        this.service ??= new AdminUserService();
        return this.service;
    }
}
