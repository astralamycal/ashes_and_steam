export class CuivreValue {
    private readonly id: number;
    private value: number;
    private trend: number;
    private date: Date;

    public constructor(data: {
        id: number;
        value: number;
        trend: number;
        date?: Date;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setValue(data.value);
        this.setTrend(data.trend);
        this.setDate(data.date ?? new Date());
    }

    public getId(): number {
        return this.id;
    }

    public getValue(): number {
        return this.value;
    }

    public setValue(value: number): void {
        this.validateDecimal(value, "value");
        this.value = value;
    }

    public getTrend(): number {
        return this.trend;
    }

    public setTrend(value: number): void {
        this.validateDecimal(value, "trend");
        this.trend = value;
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
    