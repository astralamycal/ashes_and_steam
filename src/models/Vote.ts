
class Vote {
	private id: Number = 0;
	private user_id: Number = 0;
	private decree_id: Number = 0;
	private endorses: boolean = false;

	constructor(id: Number, user_id: Number, decree_id: Number, endorses: boolean) {
		this.id = id;
		this.user_id = user_id;
		this.decree_id = decree_id;
		this.endorses = endorses;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getUser_id(): Number {
		return this.user_id;
	}
	public setUser_id(user_id: Number): void {
		this.user_id = user_id;
	}
	public getDecree_id(): Number {
		return this.decree_id;
	}
	public setDecree_id(decree_id: Number): void {
		this.decree_id = decree_id;
	}
	public getEndorses(): boolean {
		return this.endorses;
	}
	public setEndorses(endorses: boolean): void {
		this.endorses = endorses;
	}
}
