import "dotenv/config";
import { createApp } from "./src/app.ts";
import { WebSocketServer } from "ws";
import { joinRoom, leaveAllRooms } from "./src/services/ws/Connection.ts";
import { createServer } from "node:http";
import { createPostgresStore } from "./src/middlewares/session.ts"

const port = process.env.PORT || 3000;

const sessionStore = await createPostgresStore();
const sessionSecret = process.env.SESSION_SECRET

const app = createApp ({
    sessionStore,
    sessionSecret,
});

const server = createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (socket) => {
    joinRoom("public", socket);
    socket.on("close", () => leaveAllRooms(socket));
});

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/`);
});

// remove app.listen because  createServer already serves express and host WS server
