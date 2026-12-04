import type { RequestHandler } from "express";
import type { CreateEventInput, UpdateEventInput } from "../models/event.schema.ts";
import { EventService, type EventServiceContract } from "../services/EventService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class EventController {
    private service?: EventServiceContract;

    constructor(service?: EventServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (_req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listEvents() });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const event = await this.getService().createEvent(req.body as CreateEventInput);
            res.status(201).json({ data: event });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: RequestHandler = async (req, res, next) => {
        try {
            const event = await this.getService().updateEvent(
                parseIdParam(req.params.eventId, "Event ID"),
                req.body as UpdateEventInput,
            );
            res.status(200).json({ data: event });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const event = await this.getService().deleteEvent(
                parseIdParam(req.params.eventId, "Event ID"),
            );
            res.status(200).json({ data: event });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private getService(): EventServiceContract {
        this.service ??= new EventService();
        return this.service;
    }
}
