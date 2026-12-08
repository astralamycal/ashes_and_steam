export interface MessageUserDto {
    id: number;
    username: string;
}

export interface MessageDto {
    id: number;
    content: string;
    senderId: number;
    receiverId: number | null;
    createdAt: string;
    sender: MessageUserDto;
    receiver: MessageUserDto | null;
}

export interface ExportMessageDto {
    id: number;
    receiverId: number | null;
    content: string;
    createdAt: string;
}

export interface ReceivedMessageDto {
    id: number;
    senderId: number;
    content: string;
    createdAt: string;
}
