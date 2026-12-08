import { rateLimit } from "express-rate-limit";

const QUARTER_HOUR_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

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

export const registerRateLimit = createIpRateLimit(5, HOUR_MS);
export const loginRateLimit = createIpRateLimit(10, QUARTER_HOUR_MS);
export const verifyRateLimit = createIpRateLimit(10, QUARTER_HOUR_MS);
export const resendRateLimit = createIpRateLimit(3, QUARTER_HOUR_MS);
export const contactRateLimit = createIpRateLimit(5, HOUR_MS);
