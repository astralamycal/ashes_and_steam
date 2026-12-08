import express, { type RequestHandler } from "express";
import helmet from "helmet";
import { apiErrorHandler, apiNotFoundHandler } from "./middlewares/errors.ts";
import { corsMiddleware } from "./middlewares/cors.ts";
import { createSessionMiddleware } from "./middlewares/session.ts";
import { API, type ApiServices } from "./routers/API.ts";
import type { Store } from "express-session";

interface AppOptions {
    sessionStore?: Store;
    sessionSecret?: string;
    secureCookie?: boolean;
    sessionMiddleware?: RequestHandler;
    apiServices?: ApiServices;
}

export function createApp(sessionOptions: AppOptions = {}) {
    const app = express();

    app.use(helmet());
    app.use(corsMiddleware);
    app.use("/api/stripe/webhook", express.raw({ type: "application/json" }));
    app.use(express.json());
    app.get("/", (_req, res) => {
        res.send("Hello World!");
    });

    if (process.env.NODE_ENV === "production") {
        app.set("trust proxy", 1);
    }

    app.use(
        "/api",
        sessionOptions.sessionMiddleware ??
            createSessionMiddleware({
                store: sessionOptions.sessionStore,
                secret: sessionOptions.sessionSecret,
                secureCookie: sessionOptions.secureCookie,
            }),
        new API(sessionOptions.apiServices).router,
    );
    app.use("/api", apiNotFoundHandler);
    app.use("/api", apiErrorHandler);

    return app;
}
