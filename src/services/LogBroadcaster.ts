import { type AddLogInput, LogService } from "./LogService.ts";

export type { AddLogInput } from "./LogService.ts";

export class LogBroadcaster {
    constructor(private readonly logs: Pick<LogService, "logEvent"> = new LogService()) {}

    logEvent(input: AddLogInput) {
        return this.logs.logEvent(
            input.type,
            input.message,
            input.category,
            input.user_id === undefined ? {} : { userId: input.user_id },
        );
    }
}
