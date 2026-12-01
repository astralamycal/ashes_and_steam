
class Decree {
	private id: Number = 0;
	private title: string = "";
	private description: string = "";
	private open: boolean = false;

	constructor(id: Number, title: string, description: string, open: boolean) {
		this.id = id;
		this.title = title;
		this.description = description;
		this.open = open;
	}
	public getId(): Number {
		return this.id;
	}
	public setId(id: Number): void {
		this.id = id;
	}
	public getTitle(): string {
		return this.title;
	}
	public setTitle(title: string): void {
		this.title = title;
	}
	public getDescription(): string {
		return this.description;
	}
	public setDescription(description: string) {
		this.description = description;
	}
	public getOpen(): boolean {
		return this.open;
	}
	public setOpen(open: boolean) {
		this.open = open;
	}
}
