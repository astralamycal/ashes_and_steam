import type { RequestHandler } from "express";
import { ApiError } from "./errors.ts";

export function blockUserWritesDuringRedAlert(isRedAlertActive: () => boolean): RequestHandler {
    return (req, _res, next) => {
        if (req.session.user?.role !== "User" || !isRedAlertActive()) {
            next();
            return;
        }

        next(
            new ApiError(
                403,
                "READ_ONLY_DURING_ALERT",
                "Actions are disabled for users during a red alert",
            ),
        );
    };
}
