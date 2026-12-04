import WebSocket from "ws";
const rooms = new Map<string, Set<WebSocket>>();

export function joinRoom(room: string, ws: WebSocket) {
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room)!.add(ws);
}

export function leaveAllRooms(ws: WebSocket) {
    for (const [name, set] of rooms) {
        set.delete(ws);
        if (set.size === 0) rooms.delete(name);
    }
}

export function sendToRoom(room: string, data: unknown) {
    const payload = JSON.stringify(data);
    rooms.get(room)?.forEach((s) => {
        if (s.readyState === WebSocket.OPEN) s.send(payload);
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
