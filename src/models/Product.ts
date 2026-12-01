
class Product {
	private id: Number = 0;
	private name: string = "";
	private description: string = "";
	private unit_price: Number = 0;

	constructor(id: Number, name: string, description: string, unit_price: Number) {
		this.id = id;
		this.name = name;
		this.description = description;
		this.unit_price = unit_price;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getName(): string {
		return this.name;
	}
	public setName(name: string): void {
		this.name = name;
	}
	public getDescription(): string {
		return this.description;
	}
	public setDescription(description: string) {
		this.description = description;
	}
	public getUnit_price(): Number {
		return this.unit_price;
	}
	public setUnit_price(unit_price: Number) {
		this.unit_price = unit_price;
	}
}
