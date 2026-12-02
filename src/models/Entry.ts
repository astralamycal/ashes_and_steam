export class Entry {
    private readonly id!: number;
    private userId!: number;
    private notes!: string;
    private quarter!: number;
    private eventId!: number;

    constructor(id: number, userId: number, notes: string, quarter: number, eventId: number) {
        Entry.validateId(id);
        this.id = id;
        this.setUserId(userId);
        this.setNotes(notes);
        this.setQuarter(quarter);
        this.setEventId(eventId);
    }

    public getId(): number {
        return this.id;
    }
    public getUserId(): number {
        return this.userId;
    }
    public setUserId(value: number): void {
        Entry.validateForeignKey(value, "userId");
        this.userId = value;
    }
    public getNotes(): string {
        return this.notes;
    }
    public setNotes(value: string): void {
        this.notes = Entry.validateOptionalText(value, "notes");
    }
    public getQuarter(): number {
        return this.quarter;
    }
    public setQuarter(value: number): void {
        Entry.validateQuarter(value);
        this.quarter = value;
    }
    public getEventId(): number {
        return this.eventId;
    }
    public setEventId(value: number): void {
        Entry.validateForeignKey(value, "eventId");
        this.eventId = value;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)
            throw new TypeError("id doit être un entier strictement positif.");
    }
    private static validateForeignKey(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)
            throw new TypeError(`${field} doit être un entier strictement positif.`);
    }
    private static validateOptionalText(value: string, field: string): string {
        if (typeof value !== "string")
            throw new TypeError(`${field} doit être une chaîne de caractères.`);
        const normalized = value.trim();
        if (normalized.length > 255)
            throw new RangeError(`${field} ne peut pas dépasser 255 caractères.`);
        return normalized;
    }
    private static validateQuarter(value: number): void {
        if (!Number.isInteger(value) || value < 1 || value > 4)
            throw new RangeError("quarter doit être un entier compris entre 1 et 4.");
    }
}
