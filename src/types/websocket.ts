export type WebSocketRoom = "public" | "staff";

export interface WebSocketMessage<TData = unknown> {
    type: string;
    data: TData;
}
