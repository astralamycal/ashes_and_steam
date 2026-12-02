export enum ROLES {
    User = "User",
    Editor = "Editor",
    Admin = "Admin",
}

export class User {
    private readonly id: number;
    private role: ROLES;
    private username: string;
    private email: string;
    private password: string;
    private wallet: number | null;
    private promoCodeId: number;

    public constructor(data: {
        id: number;
        role?: ROLES;
        username: string;
        email: string;
        password: string;
        wallet?: number | null;
        promoCodeId: number;
    }) {
        this.validateInteger(data.id, "id");
        this.id = data.id;
        this.setRole(data.role ?? ROLES.User);
        this.setUsername(data.username);
        this.setEmail(data.email);
        this.setPassword(data.password);
        this.setWallet(data.wallet === undefined ? 10 : data.wallet);
        this.setPromoCodeId(data.promoCodeId);
    }

    public getId(): number {
        return this.id;
    }

    public getRole(): ROLES {
        return this.role;
    }

    public setRole(value: ROLES): void {
        if (!Object.values(ROLES).includes(value))
            throw new Error("role doit être une valeur ROLES valide.");
        this.role = value;
    }

    public getUsername(): string {
        return this.username;
    }

    public setUsername(value: string): void {
        this.validateString(value, "username");
        this.username = value;
    }

    public getEmail(): string {
        return this.email;
    }

    public setEmail(value: string): void {
        this.validateString(value, "email");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
            throw new Error("email doit être une adresse valide.");
        this.email = value;
    }

    public getPassword(): string {
        return this.password;
    }

    public setPassword(value: string): void {
        this.validateString(value, "password");
        this.password = value;
    }

    public getWallet(): number | null {
        return this.wallet;
    }

    public setWallet(value: number | null): void {
        if (value !== null) this.validateDecimal(value, "wallet");
        this.wallet = value;
    }

    public getPromoCodeId(): number {
        return this.promoCodeId;
    }

    public setPromoCodeId(value: number): void {
        this.validateInteger(value, "promoCodeId");
        this.promoCodeId = value;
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
