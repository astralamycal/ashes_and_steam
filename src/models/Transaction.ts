
class Transaction {
	private id: Number = 0;
	private buyer_id: Number = 0;
	private product_id: Number = 0;
	private transaction_value: Number = 0;

	constructor(id: Number, buyer_id: Number, product_id: Number, transaction_value: Number) {
		this.id = id;
		this.buyer_id = buyer_id;
		this.product_id = product_id;
		this.transaction_value = transaction_value;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getBuyer_id(): Number {
		return this.buyer_id;
	}
	public setBuyer_id(buyer_id: Number): void {
		this.buyer_id = buyer_id;
	}
	public getProduct_id(): Number {
		return this.product_id;
	}
	public setProduct_id(product_id: Number): void {
		this.product_id = product_id;
	}
	public getTransaction_value(): Number {
		return this.transaction_value;
	}
	public setTransaction_value(transaction_value: Number): void {
		this.transaction_value = transaction_value;
	}
	
}
