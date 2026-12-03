import type { Log } from "../../generated/prisma/client.ts";
import { LogService, type AddLogInput } from "./ws/LogService.ts";
import { sendToRoom } from "./ws/Connection.ts";

export class LogBroadcaster {
    constructor(private readonly logs: LogService = new LogService()) {}

    async logEvent(input: AddLogInput): Promise<Log> {
        const saved = await this.logs.addLog(input);

        if (saved.public === true) {
            sendToRoom("public", {
                type: "log",
                log: {
                    id: saved.id,
                    type: saved.type,
                    message: saved.message,
                    created_at: saved.created_at,
                },
            });
        }

        return saved;
    }
}