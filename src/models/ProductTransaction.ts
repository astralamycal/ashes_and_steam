export class ProductTransaction {
    private readonly id: number;
    private transactionId: number;
    private productId: number;
    private quantity: number;

    public constructor(data: {
        id: number;
        transactionId: number;
        productId: number;
        quantity: number;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setTransactionId(data.transactionId);
        this.setProductId(data.productId);
        this.setQuantity(data.quantity);
    }

    public getId(): number {
        return this.id;
    }

    public getTransactionId(): number {
        return this.transactionId;
    }

    public setTransactionId(value: number): void {
        this.validateInteger(value, "transactionId");
        this.transactionId = value;
    }

    public getProductId(): number {
        return this.productId;
    }

    public setProductId(value: number): void {
        this.validateInteger(value, "productId");
        this.productId = value;
    }

    public getQuantity(): number {
        return this.quantity;
    }

    public setQuantity(value: number): void {
        this.validateInteger(value, "quantity", 1);
        this.quantity = value;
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
