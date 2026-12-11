import type { RequestHandler, Router } from "express";
import { requireAuthenticated, requireRole } from "../../middlewares/auth.ts";
import { airAlertSchema } from "../../shared/schemas/air.schema.ts";
import { contactSchema } from "../../shared/schemas/contact.schema.ts";
import {
    createDecreeSchema,
    updateDecreeStatusSchema,
} from "../../shared/schemas/decree.schema.ts";
import { shiftNoteSchema, updateShiftNoteSchema } from "../../shared/schemas/entry.schema.ts";
import { createEventSchema, updateEventSchema } from "../../shared/schemas/event.schema.ts";
import { createMessageSchema } from "../../shared/schemas/message.schema.ts";
import { contactRateLimit } from "../../middlewares/rateLimit.ts";
import { castVoteSchema } from "../../shared/schemas/vote.schema.ts";
import { validateBody } from "../../middlewares/validateBody.ts";
import type { EventController } from "../../controllers/colony/EventController.ts";
import type { EntryController } from "../../controllers/colony/EntryController.ts";
import type { DecreeController } from "../../controllers/colony/DecreeController.ts";
import type { VoteController } from "../../controllers/colony/VoteController.ts";
import type { MessageController } from "../../controllers/colony/MessageController.ts";
import type { LogController } from "../../controllers/colony/LogController.ts";
import type { AirController } from "../../controllers/colony/AirController.ts";
import type { ContactController } from "../../controllers/colony/ContactController.ts";

// Vie de la colonie : événements, notes, décrets et votes, messages, journal, air, contact.
export function registerColonyRoutes(
    router: Router,
    {
        events,
        entries,
        decrees,
        votes,
        messages,
        logs,
        air,
        contact,
    }: {
        events: EventController;
        entries: EntryController;
        decrees: DecreeController;
        votes: VoteController;
        messages: MessageController;
        logs: LogController;
        air: AirController;
        contact: ContactController;
    },
    userWriteDuringAlert: RequestHandler,
): void {
    router.get("/events", events.list);
    router.post(
        "/admin/events",
        requireRole("Admin"),
        validateBody(createEventSchema),
        events.create,
    );
    router.patch(
        "/admin/events/:eventId",
        requireRole("Admin"),
        validateBody(updateEventSchema),
        events.update,
    );
    router.delete("/admin/events/:eventId", requireRole("Admin"), events.delete);
    router.get("/entries", requireAuthenticated, entries.list);
    router.post(
        "/entries",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(shiftNoteSchema),
        entries.create,
    );
    router.patch(
        "/entries/:entryId",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(updateShiftNoteSchema),
        entries.update,
    );
    router.delete("/entries/:entryId", requireAuthenticated, userWriteDuringAlert, entries.delete);

    router.get("/decrees", decrees.list);
    router.get("/decrees/:decreeId", decrees.get);
    router.get("/decrees/:decreeId/votes", votes.list);
    router.post(
        "/decrees/:decreeId/votes",
        requireAuthenticated,
        userWriteDuringAlert,
        validateBody(castVoteSchema),
        votes.create,
    );
    router.post("/decrees", requireRole("Admin"), validateBody(createDecreeSchema), decrees.create);
    router.patch(
        "/decrees/:decreeId",
        requireRole("Admin"),
        validateBody(updateDecreeStatusSchema),
        decrees.updateStatus,
    );

    router.get("/messages", requireRole("Editor", "Admin"), messages.get);
    router.post(
        "/messages",
        requireRole("Editor", "Admin"),
        validateBody(createMessageSchema),
        messages.create,
    );
    router.get("/logs", logs.get);
    router.get("/air", air.get);
    router.post("/air/alert", requireRole("Admin"), validateBody(airAlertSchema), air.setAlert);
    router.post("/contact", contactRateLimit, validateBody(contactSchema), contact.send);
}
