import type { Request } from "express";
import type { Account } from "./auth.types.ts";

const REMEMBER_ME_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export async function startPendingTwoFactorSession(
    req: Request,
    account: Account,
    remember: boolean,
): Promise<void> {
    await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => (error ? reject(error) : resolve()));
    });

    req.session.pendingTwoFactor = {
        userId: account.id,
        email: account.email,
        username: account.username,
        role: account.role,
        remember,
    };

    await new Promise<void>((resolve, reject) => {
        req.session.save((error) => (error ? reject(error) : resolve()));
    });
}

export async function startSession(
    req: Request,
    account: Account,
    remember = false,
): Promise<void> {
    await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => (error ? reject(error) : resolve()));
    });

    req.session.user = {
        id: account.id,
        role: account.role,
    };
    if (remember && req.session.cookie) {
        req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE_MS;
    }

    await saveSession(req);
}

export async function saveSession(req: Request): Promise<void> {
    await new Promise<void>((resolve, reject) => {
        req.session.save((error) => (error ? reject(error) : resolve()));
    });
}
