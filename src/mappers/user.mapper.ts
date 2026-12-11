import type {
    AdminUserDto,
    AuthenticatedUserDto,
    PublicUser,
    UserRole,
} from "../shared/dto/index.ts";
import type { AdminUserServiceContract } from "../services/admin/AdminUserService.ts";

type AdminUserRecord = Awaited<ReturnType<AdminUserServiceContract["getUser"]>>;

export function toPublicUser(user: { id: number; username?: string; role: UserRole }): PublicUser {
    return {
        id: user.id,
        ...(user.username === undefined ? {} : { username: user.username }),
        role: user.role,
    };
}

export function toAuthenticatedUserDto(user: {
    id: number;
    username: string;
    email: string;
    role: UserRole;
}): AuthenticatedUserDto {
    return {
        ...toPublicUser(user),
        username: user.username,
        email: user.email,
    };
}

export function toAdminUserDto(user: AdminUserRecord): AdminUserDto {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        wallet: user.wallet?.toFixed(2) ?? null,
    };
}
