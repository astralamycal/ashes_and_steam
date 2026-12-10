import { rateLimit } from "express-rate-limit";

const RATE_LIMIT_WINDOW_MS = 30 * 1000;

function createIpRateLimit(limit: number, windowMs: number) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler: (_req, res) => {
            res.status(429).json({
                error: {
                    code: "RATE_LIMITED",
                    message: "Too many requests. Please try again later.",
                },
            });
        },
    });
}

export const registerRateLimit = createIpRateLimit(5, RATE_LIMIT_WINDOW_MS);
export const loginRateLimit = createIpRateLimit(10, RATE_LIMIT_WINDOW_MS);
export const verifyRateLimit = createIpRateLimit(10, RATE_LIMIT_WINDOW_MS);
export const resendRateLimit = createIpRateLimit(3, RATE_LIMIT_WINDOW_MS);
export const contactRateLimit = createIpRateLimit(5, RATE_LIMIT_WINDOW_MS);
