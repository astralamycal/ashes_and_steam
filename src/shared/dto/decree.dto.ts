export interface DecreeCreatorDto {
    id: number;
    username: string;
}

export interface DecreeDto {
    id: number;
    title: string;
    description: string;
    creatorId: number;
    expiration: string;
    open: boolean;
    creator: DecreeCreatorDto;
}
