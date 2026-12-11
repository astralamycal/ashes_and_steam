import "dotenv/config";
import type { Request, Response } from "express";
import { createApp } from "./src/app.ts";
import { WebSocketServer } from "ws";
import {
    hasAllowedOrigin,
    joinRoom,
    leaveAllRooms,
    setStaffRoleResolver,
} from "./src/services/ws/Connection.ts";
import { createServer } from "node:http";
import { createPostgresStore, createSessionMiddleware } from "./src/middlewares/session.ts";
import { UserService } from "./src/services/auth/UserService.ts";
import {
    COPPER_UPDATE_INTERVAL_MS,
    CopperValueService,
} from "./src/services/economy/CopperValueService.ts";
import { createDatabasePriceRefresher, setPriceRefresher } from "./src/services/economy/pricing.ts";

const port = process.env.PORT || 3000;

const sessionStore = await createPostgresStore();
const sessionSecret = process.env.SESSION_SECRET;

const sessionParser = createSessionMiddleware({ store: sessionStore, secret: sessionSecret });
const userService = new UserService();
setStaffRoleResolver((userId) => userService.findUserRole(userId));
setPriceRefresher(createDatabasePriceRefresher());
const copperValues = new CopperValueService();

const app = createApp({
    sessionStore,
    sessionSecret,
    sessionMiddleware: sessionParser,
    apiServices: { copperValues },
});

const copperUpdateTimer = setInterval(() => {
    void copperValues.fluctuateRandomly().catch((error: unknown) => {
        console.error("Failed to update copper value automatically", error);
    });
}, COPPER_UPDATE_INTERVAL_MS);
copperUpdateTimer.unref();

const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
    let pathname: string;
    try {
        pathname = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`)
            .pathname;
    } catch {
        socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
        socket.destroy();
        return;
    }

    if (pathname !== "/ws") {
        socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
        socket.destroy();
        return;
    }

    if (!hasAllowedOrigin(request.headers.origin)) {
        socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
        socket.destroy();
        return;
    }

    sessionParser(request as Request, {} as Response, (error) => {
        if (error) {
            socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
            socket.destroy();
            return;
        }

        const userId = (request as Request).session.user?.id;
        const upgrade = (role: Awaited<ReturnType<UserService["findUserRole"]>> | null) => {
            wss.handleUpgrade(request, socket, head, (client) => {
                joinRoom("public", client);
                if (role === "Editor" || role === "Admin") {
                    joinRoom("staff", client, userId);
                }
                client.on("close", () => leaveAllRooms(client));
                wss.emit("connection", client, request);
            });
        };

        if (userId === undefined) {
            upgrade(null);
            return;
        }

        void userService
            .findUserRole(userId)
            .then(upgrade)
            .catch(() => {
                socket.write("HTTP/1.1 503 Service Unavailable\r\n\r\n");
                socket.destroy();
            });
    });
});

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/`);
});
