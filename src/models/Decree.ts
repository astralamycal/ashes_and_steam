export class Decree {
    private readonly id!: number;
    private title!: string;
    private description!: string;
    private open!: boolean;

    constructor(id: number, title: string, description: string, open: boolean) {
        Decree.validateId(id);
        this.id = id;
        this.setTitle(title);
        this.setDescription(description);
        this.setOpen(open);
    }

    public getId(): number { return this.id; }
    public getTitle(): string { return this.title; }
    public setTitle(value: string): void { this.title = Decree.validateRequiredText(value, "title"); }
    public getDescription(): string { return this.description; }
    public setDescription(value: string): void { this.description = Decree.validateOptionalText(value, "description"); }
    public getOpen(): boolean { return this.open; }
    public setOpen(value: boolean): void {
        if (typeof value !== "boolean") throw new TypeError("open doit être un booléen.");
        this.open = value;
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
    private static validateOptionalText(value: string, field: string): string {
        if (typeof value !== "string") throw new TypeError(`${field} doit être une chaîne de caractères.`);
        const normalized = value.trim();
        if (normalized.length > 255) throw new RangeError(`${field} ne peut pas dépasser 255 caractères.`);
        return normalized;
    }
}
