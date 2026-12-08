import type { RequestHandler } from "express";

const allowedMethods = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);
const allowedHeaders = new Set(["content-type", "x-2fa-code"]);

function isAllowedOrigin(origin: string): boolean {
    const configuredOrigin = process.env.APP_ORIGIN;
    if (!configuredOrigin) return false;

    try {
        return new URL(origin).origin === new URL(configuredOrigin).origin;
    } catch {
        return false;
    }
}

export const corsMiddleware: RequestHandler = (req, res, next) => {
    const origin = req.get("Origin");
    if (!origin || !isAllowedOrigin(origin)) {
        if (req.method === "OPTIONS") {
            res.sendStatus(403);
            return;
        }
        next();
        return;
    }

    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.vary("Origin");

    if (req.method !== "OPTIONS") {
        next();
        return;
    }

    const requestedMethod = req.get("Access-Control-Request-Method")?.toUpperCase();
    const requestedHeaders = (req.get("Access-Control-Request-Headers") ?? "")
        .split(",")
        .map((header) => header.trim().toLowerCase())
        .filter(Boolean);

    if (
        (requestedMethod && !allowedMethods.has(requestedMethod)) ||
        requestedHeaders.some((header) => !allowedHeaders.has(header))
    ) {
        res.sendStatus(403);
        return;
    }

    res.setHeader("Access-Control-Allow-Methods", [...allowedMethods].join(", "));
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-2FA-Code");
    res.sendStatus(204);
};
