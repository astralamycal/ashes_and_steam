import "express-session";
import type { AuthenticatedRole } from "../middlewares/auth.ts";

declare module "express-session" {
    interface SessionData {
        user?: {
            id: number;
            role: AuthenticatedRole;
        };
    }
}
