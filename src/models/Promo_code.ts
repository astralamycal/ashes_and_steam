export class PromoCode {
    private readonly id: number;
    private code: string;
    private discount: number;
    private expiration: Date;
    private active: boolean;

    public constructor(data: {
        id: number;
        code: string;
        discount: number;
        expiration: Date;
        active?: boolean;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setCode(data.code);
        this.setDiscount(data.discount);
        this.setExpiration(data.expiration);
        this.setActive(data.active ?? true);
    }

    public getId(): number {
        return this.id;
    }

    public getCode(): string {
        return this.code;
    }

    public setCode(value: string): void {
        this.validateString(value, "code");
        this.code = value;
    }

    public getDiscount(): number {
        return this.discount;
    }

    public setDiscount(value: number): void {
        this.validateDecimal(value, "discount");
        this.discount = value;
    }

    public getExpiration(): Date {
        return this.expiration;
    }

    public setExpiration(value: Date): void {
        this.validateDate(value, "expiration");
        this.expiration = value;
    }

    public getActive(): boolean {
        return this.active;
    }

    public setActive(value: boolean): void {
        this.validateBoolean(value, "active");
        this.active = value;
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
