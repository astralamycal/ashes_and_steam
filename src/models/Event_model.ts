
class Event_model {
	private id: Number = 0;
	private event_name: string = "";
	private quarter: Number = 0;

	constructor(id: Number, event_name: string, quarter: Number) {
		this.id = id;
		this.event_name = event_name;
		this.quarter = quarter;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getEvent_name(): string {
		return this.event_name;
	}
	public setEvent_name(event_name: string): void {
		this.event_name = event_name;
	}
	public getQuarter(): Number {
		return this.quarter;
	}
	public setQuarter(quarter: Number): void {
		this.quarter = quarter;
	}
	
}
