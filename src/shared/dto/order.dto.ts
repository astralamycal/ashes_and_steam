import type { PublicUser } from "./user.dto.ts";

export type OrderStatus = "PENDING" | "PAID" | "FAILED" | "CANCELED";

export interface OrderItemDto {
    productId: number;
    name: string;
    quantity: number;
    unitPrice: string;
}

export interface OrderDto {
    id: number;
    totalPrice: string;
    discountAmount: string;
    status: OrderStatus;
    date: string;
    products: OrderItemDto[];
}

export interface AdminOrderDto extends OrderDto {
    user: PublicUser;
}
