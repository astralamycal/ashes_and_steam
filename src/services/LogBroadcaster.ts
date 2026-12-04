import { Type } from "../../generated/prisma/enums.ts";
import { LogService } from "./LogService.ts";

export interface AddLogInput {
    type: Type;
    message: string;
    user_id?: number;
}

export class LogBroadcaster {
    constructor(private readonly logs: Pick<LogService, "logEvent"> = new LogService()) {}

    logEvent(input: AddLogInput) {
        return this.logs.logEvent(
            input.type,
            input.message,
            input.user_id === undefined ? {} : { userId: input.user_id },
        );
    }
}
