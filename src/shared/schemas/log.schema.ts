import { z } from "zod";
import { paginationQuerySchema } from "./common.schema.ts";

export const logQuerySchema = paginationQuerySchema.extend({
    category: z.enum(["EVENT", "MARKET", "VOTE", "ALERT", "SURVIVOR"]).optional(),
});

export type LogQuery = z.infer<typeof logQuerySchema>;
