export class Product {
    private readonly id!: number;
    private name!: string;
    private description!: string;
    private unitPrice!: number;

    constructor(id: number, name: string, description: string, unitPrice: number) {
        Product.validateId(id);
        this.id = id;
        this.setName(name);
        this.setDescription(description);
        this.setUnitPrice(unitPrice);
    }

    public getId(): number { return this.id; }
    public getName(): string { return this.name; }
    public setName(name: string): void { this.name = Product.validateRequiredText(name, "name"); }
    public getDescription(): string { return this.description; }
    public setDescription(description: string): void { this.description = Product.validateOptionalText(description, "description"); }
    public getUnitPrice(): number { return this.unitPrice; }
    public setUnitPrice(unitPrice: number): void {
        Product.validateNonNegativeNumber(unitPrice, "unitPrice");
        this.unitPrice = unitPrice;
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
    private static validateNonNegativeNumber(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new TypeError(`${field} doit être un nombre fini positif ou nul.`);
    }
}
