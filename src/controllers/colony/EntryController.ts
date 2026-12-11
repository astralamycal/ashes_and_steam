import type { Request, RequestHandler } from "express";
import type { ShiftNoteInput, UpdateShiftNoteInput } from "../../shared/schemas/entry.schema.ts";
import { toEntryDto } from "../../mappers/colony.mapper.ts";
import type { ValidatedBodyHandler } from "../../middlewares/validateBody.ts";
import { ApiError } from "../../middlewares/errors.ts";
import { EntryService, type EntryServiceContract } from "../../services/colony/EntryService.ts";
import { mapServiceError, parseIdParam } from "../requestHelpers.ts";

export class EntryController {
    private service?: EntryServiceContract;

    constructor(service?: EntryServiceContract) {
        this.service = service;
    }

    list: RequestHandler = async (req, res, next) => {
        try {
            const entries = await this.getService().listEntries(this.userId(req));
            res.status(200).json({ data: entries.map(toEntryDto) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    create: ValidatedBodyHandler<ShiftNoteInput> = async (req, res, next) => {
        try {
            const entry = await this.getService().createEntry(this.userId(req), req.body);
            res.status(201).json({ data: toEntryDto(entry) });
        } catch (error) {
            next(mapServiceError(error));
        }
    };

    update: ValidatedBodyHandler<UpdateShiftNoteInput> = async (req, res, next) => {
        try {
            const entry = await this.getService().updateEntry(
                parseIdParam(req.params.entryId, "Entry ID"),
                this.userId(req),
                req.body,
            );
            res.status(200).json({ data: toEntryDto(entry) });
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
            res.status(200).json({ data: toEntryDto(entry) });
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
