export type UserRole = "User" | "Editor" | "Admin";

export interface PublicUser {
    id: number;
    username?: string;
    role: UserRole;
}

export interface AuthenticatedUserDto extends PublicUser {
    username: string;
    email: string;
}

export interface MeProfileDto {
    id: number;
    username: string;
    email: string;
    role: UserRole;
    wallet: string;
    twoFactorEnabled: boolean;
}

export interface AdminUserDto {
    id: number;
    username: string;
    email: string;
    role: UserRole;
    wallet: string | null;
}

export interface AdminUserListDto {
    users: AdminUserDto[];
    total: number;
}
