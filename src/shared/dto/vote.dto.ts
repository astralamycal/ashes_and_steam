export interface VoteSummaryDto {
    decreeId: number;
    yes: number;
    no: number;
    total: number;
}

export interface UserVoteDto {
    id: number;
    decreeId: number;
    vote: boolean;
}
