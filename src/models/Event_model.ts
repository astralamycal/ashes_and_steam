export class Event_model {
    private readonly id!: number;
    private eventName!: string;
    private quarter!: number;

    constructor(id: number, eventName: string, quarter: number) {
        Event_model.validateId(id);
        this.id = id;
        this.setEventName(eventName);
        this.setQuarter(quarter);
    }

    public getId(): number { return this.id; }
    public getEventName(): string { return this.eventName; }
    public setEventName(value: string): void { this.eventName = Event_model.validateRequiredText(value, "eventName"); }
    public getQuarter(): number { return this.quarter; }
    public setQuarter(value: number): void {
        Event_model.validateQuarter(value);
        this.quarter = value;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError("id doit être un entier strictement positif.");
    }
    private static validateRequiredText(value: string, field: string): string {
        if (typeof value !== "string") throw new TypeError(`${field} doit être une chaîne de caractères.`);
        const normalized = value.trim();
        if (!normalized) throw new RangeError(`${field} ne peut pas être vide.`);
        if (normalized.length > 255) throw new RangeError(`${field} ne peut pas dépasser 255 caractères.`);
        return normalized;
    }
    private static validateQuarter(value: number): void {
        if (!Number.isInteger(value) || value < 1 || value > 4) throw new RangeError("quarter doit être un entier compris entre 1 et 4.");
    }
}
