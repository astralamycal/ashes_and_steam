export class Cuivre_value {
    private readonly id!: number;
    private baseValue!: number;
    private multiplicator!: number;

    constructor(id: number, baseValue: number, multiplicator: number) {
        Cuivre_value.validateId(id);
        this.id = id;
        this.setBaseValue(baseValue);
        this.setMultiplicator(multiplicator);
    }

    public getId(): number { return this.id; }
    public getBaseValue(): number { return this.baseValue; }
    public setBaseValue(value: number): void {
        Cuivre_value.validateNonNegativeNumber(value, "baseValue");
        this.baseValue = value;
    }
    public getMultiplicator(): number { return this.multiplicator; }
    public setMultiplicator(value: number): void {
        if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
            throw new TypeError("multiplicator doit être un nombre fini strictement positif.");
        }
        this.multiplicator = value;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError("id doit être un entier strictement positif.");
    }
    private static validateNonNegativeNumber(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new TypeError(`${field} doit être un nombre fini positif ou nul.`);
    }
}
