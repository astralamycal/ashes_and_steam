import "dotenv/config";
import { createApp } from "./src/app.ts";
import { WebSocketServer } from "ws";
import { joinRoom, leaveAllRooms } from "./src/services/ws/Connection.ts";
import { createServer } from "node:http";


const port = process.env.PORT || 3000;

const app = createApp();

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