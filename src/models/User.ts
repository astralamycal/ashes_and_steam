
class User {
	private id: Number = 0;
	private username: string = "";
	private email: string = "";
	private wallet: Number = 0;
	private password: string = "";

	constructor(id: Number, username: string, email: string, wallet: Number, password: string) {
		this.id = id;
		this.username = username;
		this.email = email;
		this.wallet = wallet;
		this.password = password;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getUsername(): string {
		return this.username;
	}
	public setUsername(username: string): void {
		this.username = username;
	}
	public getEmail(): string {
		return this.email;
	}
	public setEmail(email: string) {
		this.email = email;
	}
	public getWallet(): Number {
		return this.wallet;
	}
	public setWallet(wallet: Number) {
		this.wallet = wallet;
	}
	public getPassword(): string {
		return this.password;
	}
	public setPassword(password: string) {
		this.password = password;
	}
}
