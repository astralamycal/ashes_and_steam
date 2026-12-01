
class Cuivre_value {
	private id: Number = 0;
	private base_value: Number = 0;
	private multiplicator: Number = 0;

	constructor(id: Number, base_value: Number, multiplicator: Number) {
		this.id = id;
		this.base_value = base_value;
		this.multiplicator = multiplicator;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getBase_value(): Number {
		return this.base_value;
	}
	public setBase_value(base_value: Number): void {
		this.base_value = base_value;
	}
	public getMultiplicator(): Number {
		return this.multiplicator;
	}
	public setMultiplicator(multiplicator: Number): void {
		this.multiplicator = multiplicator;
	}
}
