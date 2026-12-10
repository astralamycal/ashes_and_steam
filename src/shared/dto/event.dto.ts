export type EventTypeDto = "RAVITAILLEMENT" | "MAINTENANCE" | "COUVRE_FEU" | "AUTRE";

export interface EventDto {
    id: number;
    title: string;
    type: EventTypeDto;
    date: string;
}
