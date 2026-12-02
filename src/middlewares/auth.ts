import type { RequestHandler } from "express";
import { ApiError } from "./errors.ts";

export const AUTHENTICATED_ROLES = ["User", "Editor", "Admin"] as const;
export type AuthenticatedRole = (typeof AUTHENTICATED_ROLES)[number];
export type ApplicationRole = "Guest" | AuthenticatedRole;

export function requireRole(...allowedRoles: ApplicationRole[]): RequestHandler {
    return (req, _res, next) => {
        next(roleAccessError(req.session.user?.role, allowedRoles));
    };
}

export const requireAuthenticated = requireRole(...AUTHENTICATED_ROLES);

export function roleAccessError(
    role: unknown,
    allowedRoles: readonly ApplicationRole[],
): ApiError | undefined {
    if (role === undefined || role === null || role === "Guest") {
        return allowedRoles.includes("Guest")
            ? undefined
            : new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
    }

    if (!isAuthenticatedRole(role)) {
        return new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
    }

    if (!allowedRoles.includes(role)) {
        return new ApiError(403, "FORBIDDEN", "You do not have access to this resource");
    }

    return undefined;
}

function isAuthenticatedRole(role: unknown): role is AuthenticatedRole {
    return AUTHENTICATED_ROLES.some((allowedRole) => allowedRole === role);
}
