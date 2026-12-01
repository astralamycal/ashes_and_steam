
class Entrie {
	private id: Number = 0;
	private user_id: Number = 0;
	private notes: string = "";
	private quarter: Number = 0;
	private event_id: Number = 0;

	constructor(id: Number, user_id: Number, notes: string, quarter: Number, event_id: Number) {
		this.id = id;
		this.user_id = user_id;
		this.notes = notes;
		this.quarter = quarter;
		this.event_id = event_id;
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
	public getNotes(): string {
		return this.notes;
	}
	public setNotes(notes: string) {
		this.notes = notes;
	}
	public getQuarter(): Number {
		return this.quarter;
	}
	public setQuarter(quarter: Number) {
		this.quarter = quarter;
	}
	public getEvent_id(): Number {
		return this.event_id;
	}
	public setEvent_id(event_id: Number) {
		this.event_id = event_id;
	}
}
