import { Prisma } from "../../generated/prisma/client.ts";
import type {
    CreateAdminUserInput,
    UpdateAdminUserInput,
} from "../shared/schemas/adminUser.schema.ts";
import { hashPassword } from "../utils/SecurityConfig.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { ApiServiceError } from "./ApiServiceError.ts";

const userSelect = {
    id: true,
    username: true,
    email: true,
    role: true,
    wallet: true,
} as const;

type UserRecord = Prisma.UserGetPayload<{ select: typeof userSelect }>;
type UserRole = UserRecord["role"];

interface UserOperations {
    user: {
        findMany(args: {
            where?: { role: UserRole };
            orderBy: { id: "asc" };
            skip: number;
            take: number;
            select: typeof userSelect;
        }): Promise<UserRecord[]>;
        findUnique(args: {
            where: { id: number };
            select: typeof userSelect;
        }): Promise<UserRecord | null>;
        count(args: { where?: { role: UserRole } }): Promise<number>;
        create(args: {
            data: {
                username: string;
                email: string;
                password: string;
                role: UserRole;
                wallet?: string;
            };
            select: typeof userSelect;
        }): Promise<UserRecord>;
        update(args: {
            where: { id: number };
            data: Prisma.UserUncheckedUpdateInput;
            select: typeof userSelect;
        }): Promise<UserRecord>;
        delete(args: { where: { id: number }; select: typeof userSelect }): Promise<UserRecord>;
    };
}

interface AdminUserDatabase extends UserOperations {
    $transaction<T>(
        callback: (transaction: UserOperations) => Promise<T>,
        options: { isolationLevel: "Serializable" },
    ): Promise<T>;
}

export interface AdminUserServiceContract {
    listUsers(options: {
        role?: UserRole;
        offset: number;
        limit: number;
    }): Promise<{ users: UserRecord[]; total: number }>;
    getUser(id: number): Promise<UserRecord>;
    createUser(input: CreateAdminUserInput): Promise<UserRecord>;
    updateUser(actorId: number, id: number, input: UpdateAdminUserInput): Promise<UserRecord>;
    deleteUser(actorId: number, id: number): Promise<UserRecord>;
}

export class AdminUserService implements AdminUserServiceContract {
    constructor(private readonly db: AdminUserDatabase = getPrismaClient()) {}

    async listUsers(options: {
        role?: UserRole;
        offset: number;
        limit: number;
    }): Promise<{ users: UserRecord[]; total: number }> {
        const where = options.role === undefined ? undefined : { role: options.role };
        const [users, total] = await Promise.all([
            this.db.user.findMany({
                ...(where ? { where } : {}),
                orderBy: { id: "asc" },
                skip: options.offset,
                take: options.limit,
                select: userSelect,
            }),
            this.db.user.count(where ? { where } : {}),
        ]);
        return { users, total };
    }

    async getUser(id: number): Promise<UserRecord> {
        const user = await this.db.user.findUnique({ where: { id }, select: userSelect });
        if (!user) {
            throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
        }
        return user;
    }

    async createUser(input: CreateAdminUserInput): Promise<UserRecord> {
        try {
            return await this.db.user.create({
                data: {
                    username: input.username,
                    email: input.email,
                    password: await hashPassword(input.password),
                    role: input.role ?? "User",
                    ...(input.wallet === undefined ? {} : { wallet: input.wallet }),
                },
                select: userSelect,
            });
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async updateUser(
        actorId: number,
        id: number,
        input: UpdateAdminUserInput,
    ): Promise<UserRecord> {
        if (actorId === id && input.role !== undefined && input.role !== "Admin") {
            throw new ApiServiceError(
                409,
                "CANNOT_CHANGE_OWN_ROLE",
                "Administrators cannot remove their own administrator role",
            );
        }

        try {
            return await this.db.$transaction(
                async (transaction) => {
                    const current = await transaction.user.findUnique({
                        where: { id },
                        select: userSelect,
                    });
                    if (!current) {
                        throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
                    }
                    await this.ensureAdminRemains(transaction, current.role, input.role);

                    const { password, ...userData } = input;
                    return transaction.user.update({
                        where: { id },
                        data: {
                            ...userData,
                            ...(password === undefined
                                ? {}
                                : { password: await hashPassword(password) }),
                        },
                        select: userSelect,
                    });
                },
                { isolationLevel: "Serializable" },
            );
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    async deleteUser(actorId: number, id: number): Promise<UserRecord> {
        if (actorId === id) {
            throw new ApiServiceError(
                409,
                "CANNOT_DELETE_SELF",
                "Administrators cannot delete themselves",
            );
        }

        try {
            return await this.db.$transaction(
                async (transaction) => {
                    const current = await transaction.user.findUnique({
                        where: { id },
                        select: userSelect,
                    });
                    if (!current) {
                        throw new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
                    }
                    await this.ensureAdminRemains(transaction, current.role, undefined, true);
                    return transaction.user.delete({ where: { id }, select: userSelect });
                },
                { isolationLevel: "Serializable" },
            );
        } catch (error) {
            throw this.mapDatabaseError(error);
        }
    }

    private async ensureAdminRemains(
        transaction: UserOperations,
        currentRole: UserRole,
        nextRole?: UserRole,
        deleting = false,
    ): Promise<void> {
        if (currentRole !== "Admin" || (!deleting && nextRole === undefined)) {
            return;
        }
        if (!deleting && nextRole === "Admin") {
            return;
        }

        const adminCount = await transaction.user.count({ where: { role: "Admin" } });
        if (adminCount <= 1) {
            throw new ApiServiceError(
                409,
                "LAST_ADMIN_REQUIRED",
                "The last administrator cannot be removed or demoted",
            );
        }
    }

    private mapDatabaseError(error: unknown): unknown {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2025") {
                return new ApiServiceError(404, "USER_NOT_FOUND", "User does not exist");
            }
            if (error.code === "P2002") {
                return new ApiServiceError(
                    409,
                    "USER_ALREADY_EXISTS",
                    "Username or email is already in use",
                );
            }
            if (error.code === "P2003") {
                return new ApiServiceError(
                    409,
                    "USER_IN_USE",
                    "User cannot be deleted while referenced by other records",
                );
            }
        }
        return error;
    }
}
