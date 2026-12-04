import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import type { RequestHandler } from "express";
import type { Store } from "express-session";
import { Roles } from "../../generated/prisma/enums.ts";

const PostgresSessionStore = connectPgSimple(session);

interface SessionOptions {
    store?: Store;
    secret?: string;
    secureCookie?: boolean;
}

export function createSessionMiddleware(options: SessionOptions = {}): RequestHandler {
    const secret = options.secret ?? process.env.SESSION_SECRET;
    if (!secret) {
        throw new Error("SESSION_SECRET must be set before starting the API");
    }

    const store = options.store ?? createPostgresStore();
    const secureCookie = options.secureCookie ?? process.env.NODE_ENV === "production";

    return session({
        name: "ashes.sid",
        secret,
        store,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: secureCookie,
            sameSite: "lax",
            maxAge: 30 * 60 * 1000,
        },
    });
}

export function createPostgresStore(): Store {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL must be set to store API sessions");
    }

    return new PostgresSessionStore({
        conString: connectionString,
        createTableIfMissing: false,
    });
}
