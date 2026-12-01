export class Vote {
    private readonly id: number;
    private decreeId: number;
    private userId: number;
    private vote: boolean;

    public constructor(data: {
        id: number;
        decreeId: number;
        userId: number;
        vote: boolean;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setDecreeId(data.decreeId);
        this.setUserId(data.userId);
        this.setVote(data.vote);
    }

    public getId(): number {
        return this.id;
    }

    public getDecreeId(): number {
        return this.decreeId;
    }

    public setDecreeId(value: number): void {
        this.validateInteger(value, "decreeId");
        this.decreeId = value;
    }

    public getUserId(): number {
        return this.userId;
    }

    public setUserId(value: number): void {
        this.validateInteger(value, "userId");
        this.userId = value;
    }

    public getVote(): boolean {
        return this.vote;
    }

    public setVote(value: boolean): void {
        this.validateBoolean(value, "vote");
        this.vote = value;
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
