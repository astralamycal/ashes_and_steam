import { useEffect, useRef } from "react";

type Handler = (data: unknown) => void;

const handlers = new Map<string, Set<Handler>>();
let socket: WebSocket | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let attempt = 0;

function connect() {
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    socket = new WebSocket(`${protocol}://${location.host}/ws`);
    socket.onopen = () => {
        attempt = 0;
    };
    socket.onmessage = (event) => {
        try {
            const { type, data } = JSON.parse(String(event.data)) as {
                type: string;
                data: unknown;
            };
            handlers.get(type)?.forEach((handler) => handler(data));
        } catch {
            // Message illisible : ignoré.
        }
    };
    socket.onclose = () => {
        socket = undefined;
        if (handlers.size === 0) return;
        // Reconnexion automatique : 1 s, 2 s, 4 s… plafonnée à 30 s.
        retryTimer = setTimeout(connect, Math.min(1000 * 2 ** attempt++, 30_000));
    };
}

function subscribe(type: string, handler: Handler) {
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type)!.add(handler);
    if (!socket && retryTimer === undefined) connect();

    return () => {
        const set = handlers.get(type);
        set?.delete(handler);
        if (set?.size === 0) handlers.delete(type);
        if (handlers.size === 0) {
            clearTimeout(retryTimer);
            retryTimer = undefined;
            attempt = 0;
            socket?.close();
        }
    };
}

// Un seul WebSocket `/ws` partagé par toute l'appli : chaque composant écoute un type de message.
export function useSocket<T>(type: string, onMessage: (data: T) => void) {
    const latest = useRef(onMessage);
    latest.current = onMessage;

    useEffect(() => subscribe(type, (data) => latest.current(data as T)), [type]);
}
