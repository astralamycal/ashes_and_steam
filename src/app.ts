import express from "express";
import { apiErrorHandler, apiNotFoundHandler } from "./middlewares/errors.ts";
import { createSessionMiddleware } from "./middlewares/session.ts";
import { createApiRouter } from "./routers/API.ts";
import type { AuthControllerServices } from "./controllers/AuthController.ts";
import type { Store } from "express-session";

interface AppOptions {
    sessionStore?: Store;
    sessionSecret?: string;
    secureCookie?: boolean;
    apiServices?: AuthControllerServices;
}

export function createApp(sessionOptions: AppOptions = {}) {
    const app = express();

    app.use(express.json());
    app.get("/", (_req, res) => {
        res.send("Hello World!");
    });

    if (process.env.NODE_ENV === "production") {
        app.set("trust proxy", 1);
    }

    app.use(
        "/api",
        createSessionMiddleware({
            store: sessionOptions.sessionStore,
            secret: sessionOptions.sessionSecret,
            secureCookie: sessionOptions.secureCookie,
        }),
        createApiRouter(sessionOptions.apiServices),
    );
    app.use("/api", apiNotFoundHandler);
    app.use("/api", apiErrorHandler);

    return app;
}
