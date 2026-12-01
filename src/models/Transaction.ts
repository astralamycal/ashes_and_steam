export class Transaction {
    private readonly id: number;
    private userId: number;
    private total_price: number;
    private date: Date;

    public constructor(data: {
        id: number;
        userId: number;
        total_price: number;
        date?: Date;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setUserId(data.userId);
        this.setTotal_price(data.total_price);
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

    public getTotal_price(): number {
        return this.total_price;
    }

    public setTotal_price(value: number): void {
        this.validateDecimal(value, "total_price");
        this.total_price = value;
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
