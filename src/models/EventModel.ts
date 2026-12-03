import { EventType } from "../../generated/prisma/enums.ts";

export class EventModel {
    private readonly id: number;
    private title: string;
    private type: EventType;
    private date: Date;

    public constructor(data: { id: number; title: string; type: EventType; date: Date }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setTitle(data.title);
        this.setType(data.type);
        this.setDate(data.date);
    }

    public getId(): number {
        return this.id;
    }

    public getTitle(): string {
        return this.title;
    }

    public setTitle(value: string): void {
        this.validateString(value, "title");
        this.title = value;
    }

    public getType(): EventType {
        return this.type;
    }

    public setType(value: EventType): void {
        if (!Object.values(EventType).includes(value)) {
            throw new Error("type doit être un type d'événement valide.");
        }
        this.type = value;
    }

    public getDate(): Date {
        return this.date;
    }

    public setDate(value: Date): void {
        this.validateDate(value, "date");
        this.date = value;
    }

    private validateInteger(value: number, fieldName: string, minimum = 1): void {
        if (!Number.isInteger(value) || value < minimum) {
            throw new Error(`${fieldName} doit être un entier supérieur ou égal à ${minimum}.`);
        }
    }

    private validateDecimal(value: number, fieldName: string): void {
        if (!Number.isFinite(value) || value < 0 || value > 99999999.99) {
            throw new Error(`${fieldName} doit être compris entre 0 et 99999999.99.`);
        }
        if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-8) {
            throw new Error(`${fieldName} doit avoir au maximum deux décimales.`);
        }
    }

    private validateString(value: string, fieldName: string): void {
        if (typeof value !== "string" || value.trim().length === 0) {
            throw new Error(`${fieldName} ne peut pas être vide.`);
        }
    }

    private validateDate(value: Date, fieldName: string): void {
        if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
            throw new Error(`${fieldName} doit être une date valide.`);
        }
    }

    private validateBoolean(value: boolean, fieldName: string): void {
        if (typeof value !== "boolean") {
            throw new Error(`${fieldName} doit être un booléen.`);
        }
    }
}
