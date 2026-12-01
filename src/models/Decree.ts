export class Decree {
    private readonly id: number;
    private title: string;
    private creatorId: number;
    private description: string;
    private expiration: Date;
    private open: boolean;

    public constructor(data: {
        id: number;
        title: string;
        creatorId: number;
        description: string;
        expiration: Date;
        open?: boolean;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setTitle(data.title);
        this.setCreatorId(data.creatorId);
        this.setDescription(data.description);
        this.setExpiration(data.expiration);
        this.setOpen(data.open ?? true);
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

    public getCreatorId(): number {
        return this.creatorId;
    }

    public setCreatorId(value: number): void {
        this.validateInteger(value, "creatorId");
        this.creatorId = value;
    }

    public getDescription(): string {
        return this.description;
    }

    public setDescription(value: string): void {
        this.validateString(value, "description");
        this.description = value;
    }

    public getExpiration(): Date {
        return this.expiration;
    }

    public setExpiration(value: Date): void {
        this.validateDate(value, "expiration");
        this.expiration = value;
    }

    public getOpen(): boolean {
        return this.open;
    }

    public setOpen(value: boolean): void {
        this.validateBoolean(value, "open");
        this.open = value;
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
