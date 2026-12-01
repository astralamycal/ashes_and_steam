export class TwoFactorAuth {
    private readonly id: number;
    private userId: number;
    private code: string;
    private enabled: boolean;
    private expiration: Date;
    private date: Date;

    public constructor(data: {
        id: number;
        userId: number;
        code: string;
        enabled?: boolean;
        expiration: Date;
        date?: Date;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setUserId(data.userId);
        this.setCode(data.code);
        this.setEnabled(data.enabled ?? false);
        this.setExpiration(data.expiration);
        this.setDate(data.date ?? new Date());
    }

    public getId(): number {
        return this.id;
    }

    public getUserId(): number {
        return this.userId;
    }

    public setUserId(value: number): void {
        this.validateInteger(value, "userId");
        this.userId = value;
    }

    public getCode(): string {
        return this.code;
    }

    public setCode(value: string): void {
        this.validateString(value, "code");
        this.code = value;
    }

    public getEnabled(): boolean {
        return this.enabled;
    }

    public setEnabled(value: boolean): void {
        this.validateBoolean(value, "enabled");
        this.enabled = value;
    }

    public getExpiration(): Date {
        return this.expiration;
    }

    public setExpiration(value: Date): void {
        this.validateDate(value, "expiration");
        this.expiration = value;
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
