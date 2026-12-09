import WebSocket from "ws";
import type { WebSocketMessage, WebSocketRoom } from "../../types/websocket.ts";

const rooms = new Map<string, Set<WebSocket>>();
const staffUserIds = new WeakMap<WebSocket, number>();
const staffBroadcastQueues = new WeakMap<WebSocket, Promise<void>>();
let findStaffRole: ((userId: number) => Promise<string | null>) | undefined;

export function setStaffRoleResolver(resolver: (userId: number) => Promise<string | null>): void {
    findStaffRole = resolver;
}

export function joinRoom(room: WebSocketRoom, ws: WebSocket, userId?: number) {
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room)!.add(ws);
    if (room === "staff" && userId !== undefined) staffUserIds.set(ws, userId);
}

export function leaveAllRooms(ws: WebSocket) {
    for (const [name, set] of rooms) {
        set.delete(ws);
        if (set.size === 0) rooms.delete(name);
    }
    staffUserIds.delete(ws);
}

export function broadcast<TData>(room: WebSocketRoom, type: string, data: TData): void {
    const message: WebSocketMessage<TData> = { type, data };
    const payload = JSON.stringify(message);
    rooms.get(room)?.forEach((s) => {
        if (room === "staff") {
            queueStaffDelivery(s, payload);
            return;
        }
        if (s.readyState === WebSocket.OPEN) s.send(payload);
    });
}

function queueStaffDelivery(ws: WebSocket, payload: string): void {
    const userId = staffUserIds.get(ws);
    if (userId === undefined || !findStaffRole) return;

    const previous = staffBroadcastQueues.get(ws) ?? Promise.resolve();
    const delivery = previous
        .then(async () => {
            const role = await findStaffRole!(userId);
            if (role !== "Editor" && role !== "Admin") {
                leaveAllRooms(ws);
                return;
            }
            if (ws.readyState === WebSocket.OPEN) ws.send(payload);
        })
        .catch((error: unknown) => {
            console.error("Failed to verify WebSocket staff role", error);
            leaveAllRooms(ws);
        });

    staffBroadcastQueues.set(ws, delivery);
    void delivery.finally(() => {
        if (staffBroadcastQueues.get(ws) === delivery) staffBroadcastQueues.delete(ws);
    });
}

export function hasAllowedOrigin(origin: string | undefined): boolean {
    const allowedOrigin = process.env.APP_ORIGIN;
    if (!origin || !allowedOrigin) return false;

    try {
        return new URL(origin).origin === new URL(allowedOrigin).origin;
    } catch {
        return false;
    }
}
