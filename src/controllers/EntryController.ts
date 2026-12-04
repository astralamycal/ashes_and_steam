import type { Request, RequestHandler } from "express";
import type { ShiftNoteInput, UpdateShiftNoteInput } from "../models/entry.schema.ts";
import { ApiError } from "../middlewares/errors.ts";
import { EntryService, type EntryServiceContract } from "../services/EntryService.ts";
import { mapServiceError, parseIdParam } from "./controllerHelpers.ts";

export class EntryController {
    private service?: EntryServiceContract;

    constructor(service?: EntryServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            res.status(200).json({ data: await this.getService().listEntries(this.userId(req)) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: RequestHandler = async (req, res, next) => {
        try {
            const entry = await this.getService().createEntry(
                this.userId(req),
                req.body as ShiftNoteInput,
            );
            res.status(201).json({ data: entry });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: RequestHandler = async (req, res, next) => {
        try {
            const entry = await this.getService().updateEntry(
                parseIdParam(req.params.entryId, "Entry ID"),
                this.userId(req),
                req.body as UpdateShiftNoteInput,
            );
            res.status(200).json({ data: entry });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    delete: RequestHandler = async (req, res, next) => {
        try {
            const entry = await this.getService().deleteEntry(
                parseIdParam(req.params.entryId, "Entry ID"),
                this.userId(req),
            );
            res.status(200).json({ data: entry });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    private userId(req: Request): number {
        const userId = req.session.user?.id;
        if (!userId) {
            throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required");
        }
        return userId;
    }

    private getService(): EntryServiceContract {
        this.service ??= new EntryService();
        return this.service;
    }
}
