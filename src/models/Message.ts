export class Message {
    private readonly id: number;
    private senderId: number;
    private receiverId: number | null;
    private content: string;
    private createdAt: Date;

    public constructor(data: {
        id: number;
        senderId: number;
        receiverId?: number | null;
        content: string;
        createdAt?: Date;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setSenderId(data.senderId);
        this.setReceiverId(data.receiverId ?? null);
        this.setContent(data.content);
        this.setCreatedAt(data.createdAt ?? new Date());
    }

    public getId(): number {
        return this.id;
    }

    public getSenderId(): number {
        return this.senderId;
    }

    public setSenderId(value: number): void {
        this.validateInteger(value, "senderId");
        this.senderId = value;
    }

    public getReceiverId(): number | null {
        return this.receiverId;
    }

    public setReceiverId(value: number | null): void {
        if (value !== null) this.validateInteger(value, "receiverId");
        this.receiverId = value;
    }

    public getContent(): string {
        return this.content;
    }

    public setContent(value: string): void {
        this.validateString(value, "content");
        this.content = value;
    }

    public getCreatedAt(): Date {
        return this.createdAt;
    }

    public setCreatedAt(value: Date): void {
        this.validateDate(value, "createdAt");
        this.createdAt = value;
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
