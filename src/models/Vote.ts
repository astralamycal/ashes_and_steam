export class Vote {
    private readonly id!: number;
    private userId!: number;
    private decreeId!: number;
    private endorses!: boolean;

    constructor(id: number, userId: number, decreeId: number, endorses: boolean) {
        Vote.validateId(id);
        this.id = id;
        this.setUserId(userId);
        this.setDecreeId(decreeId);
        this.setEndorses(endorses);
    }

    public getId(): number { return this.id; }
    public getUserId(): number { return this.userId; }
    public setUserId(value: number): void { Vote.validateForeignKey(value, "userId"); this.userId = value; }
    public getDecreeId(): number { return this.decreeId; }
    public setDecreeId(value: number): void { Vote.validateForeignKey(value, "decreeId"); this.decreeId = value; }
    public getEndorses(): boolean { return this.endorses; }
    public setEndorses(value: boolean): void {
        if (typeof value !== "boolean") throw new TypeError("endorses doit être un booléen.");
        this.endorses = value;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError("id doit être un entier strictement positif.");
    }
    private static validateForeignKey(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new TypeError(`${field} doit être un entier strictement positif.`);
    }
}
