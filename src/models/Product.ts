export class Product {
    private readonly id: number;
    private name: string;
    private description: string;
    private unit_price: number;
    private stock: number;
    private image_url: string;
    private like: number;
    private vue: number;

    public constructor(data: {
        id: number;
        name: string;
        description: string;
        unit_price: number;
        stock: number;
        image_url: string;
        like?: number;
        vue?: number;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setName(data.name);
        this.setDescription(data.description);
        this.setUnit_price(data.unit_price);
        this.setStock(data.stock);
        this.setImage_url(data.image_url);
        this.setLike(data.like ?? 0);
        this.setVue(data.vue ?? 0);
    }

    public getId(): number {
        return this.id;
    }

    public getName(): string {
        return this.name;
    }

    public setName(value: string): void {
        this.validateString(value, "name");
        this.name = value;
    }

    public getDescription(): string {
        return this.description;
    }

    public setDescription(value: string): void {
        this.validateString(value, "description");
        this.description = value;
    }

    public getUnit_price(): number {
        return this.unit_price;
    }

    public setUnit_price(value: number): void {
        this.validateDecimal(value, "unit_price");
        this.unit_price = value;
    }

    public getStock(): number {
        return this.stock;
    }

    public setStock(value: number): void {
        this.validateInteger(value, "stock", 0);
        this.stock = value;
    }

    public getImage_url(): string {
        return this.image_url;
    }

    public setImage_url(value: string): void {
        this.validateString(value, "image_url");
        try {
            new URL(value);
        } catch {
            throw new Error("image_url doit être une URL valide.");
        }
        this.image_url = value;
    }

    public getLike(): number {
        return this.like;
    }

    public setLike(value: number): void {
        this.validateInteger(value, "like", 0);
        this.like = value;
    }

    public getVue(): number {
        return this.vue;
    }

    public setVue(value: number): void {
        this.validateInteger(value, "vue", 0);
        this.vue = value;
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
