import type { RequestHandler } from "express";
import type { CreateEventInput, UpdateEventInput } from "../../shared/schemas/event.schema.ts";
import { toEventDto } from "../../mappers/colony.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { EventService, type EventServiceContract } from "../../services/colony/EventService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class EventController {
    private service?: EventServiceContract;

    constructor(service?: EventServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            const events = await this.getService().listEvents();
            res.status(200).json({ data: events.map(toEventDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<CreateEventInput> = async (req, res, next) => {
        try {
            const event = await this.getService().createEvent(req.body);
            res.status(201).json({ data: toEventDto(event) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateEventInput> = async (req, res, next) => {
        try {
            const event = await this.getService().updateEvent(
                parseIdParam(req.params.eventId, "Event ID"),
                req.body,
            );
            res.status(200).json({ data: toEventDto(event) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const event = await this.getService().deleteEvent(
                parseIdParam(req.params.eventId, "Event ID"),
            );
            res.status(200).json({ data: toEventDto(event) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): EventServiceContract {
        this.service ??= new EventService();
        return this.service;
    }
}
