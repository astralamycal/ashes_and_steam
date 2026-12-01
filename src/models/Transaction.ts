export class Transaction {
    private readonly id!: number;
    private buyerId!: number;
    private productId!: number;
    private transactionValue!: number;

    constructor(id: number, buyerId: number, productId: number, transactionValue: number) {
        Transaction.validateId(id);
        this.id = id;
        this.setBuyerId(buyerId);
        this.setProductId(productId);
        this.setTransactionValue(transactionValue);
    }

    public getId(): number { return this.id; }
    public getBuyerId(): number { return this.buyerId; }
    public setBuyerId(buyerId: number): void { Transaction.validateForeignKey(buyerId, "buyerId"); this.buyerId = buyerId; }
    public getProductId(): number { return this.productId; }
    public setProductId(productId: number): void { Transaction.validateForeignKey(productId, "productId"); this.productId = productId; }
    public getTransactionValue(): number { return this.transactionValue; }
    public setTransactionValue(value: number): void {
        Transaction.validateNonNegativeNumber(value, "transactionValue");
        this.transactionValue = value;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError("id doit être un entier strictement positif.");
    }
    private static validateForeignKey(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError(`${field} doit être un entier strictement positif.`);
    }
    private static validateNonNegativeNumber(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new TypeError(`${field} doit être un nombre fini positif ou nul.`);
    }
}
