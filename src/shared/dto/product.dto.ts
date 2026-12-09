import type { CategoryDto } from "./category.dto.ts";

export interface ProductDto {
    id: number;
    name: string;
    description: string;
    categoryId: number;
    category: CategoryDto;
    unitPrice: string;
    stock: number;
    imageUrl: string;
    likeCount: number;
    viewCount: number;
}

export interface ProductPriceHistoryDto {
    id: number;
    price: string;
    createdAt: string;
}

export interface ProductLikeDto {
    productId: number;
    likes: number;
    liked: boolean;
}
