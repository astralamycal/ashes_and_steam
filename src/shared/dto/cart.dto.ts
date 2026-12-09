export interface CartItemDto {
    productId: number;
    name: string;
    imageUrl: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
}

export interface CartDto {
    items: CartItemDto[];
    total: string;
}
