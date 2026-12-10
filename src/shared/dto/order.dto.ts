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

// Jours et semaines en UTC, du plus ancien au plus récent ; `start` au format AAAA-MM-JJ.
export interface AdminSalesStatsDto {
    sales: { start: string; orders: number; copper: string }[];
    promoUses: { start: string; uses: number }[];
}
