export class User {
    private readonly id!: number;
    private role!: string;
    private username!: string;
    private email!: string;
    private password!: string;
    private wallet!: number;

    constructor(id: number, role: string, username: string, email: string, password: string, wallet: number) {
        User.validateId(id);
        this.id = id;
        this.setRole(role);
        this.setUsername(username);
        this.setEmail(email);
        this.setPassword(password);
        this.setWallet(wallet);
    }

    public getId(): number { return this.id; }
    public getRole(): string { return this.role; }
    public setRole(role: string): void { this.role = User.validateRequiredText(role, "role"); }
    public getUsername(): string { return this.username; }
    public setUsername(username: string): void { this.username = User.validateRequiredText(username, "username"); }
    public getEmail(): string { return this.email; }
    public setEmail(email: string): void {
        const value = User.validateRequiredText(email, "email");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            throw new RangeError("email doit respecter un format valide.");
        }
        this.email = value;
    }
    public getPassword(): string { return this.password; }
    public setPassword(password: string): void { this.password = User.validateRequiredText(password, "password"); }
    public getWallet(): number { return this.wallet; }
    public setWallet(wallet: number): void {
        User.validateNonNegativeNumber(wallet, "wallet");
        this.wallet = wallet;
    }

    private static validateId(value: number): void {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
            throw new TypeError("id doit être un entier strictement positif.");
        }
    }

    private static validateRequiredText(value: string, field: string): string {
        if (typeof value !== "string") throw new TypeError(`${field} doit être une chaîne de caractères.`);
        const normalized = value.trim();
        if (!normalized) throw new RangeError(`${field} ne peut pas être vide.`);
        if (normalized.length > 255) throw new RangeError(`${field} ne peut pas dépasser 255 caractères.`);
        return normalized;
    }

    private static validateNonNegativeNumber(value: number, field: string): void {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
            throw new TypeError(`${field} doit être un nombre fini positif ou nul.`);
        }
    }
}
