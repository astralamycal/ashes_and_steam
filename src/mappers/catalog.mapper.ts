import type {
    CategoryDto,
    CopperValueDto,
    ProductDto,
    ProductLikeDto,
    ProductPriceHistoryDto,
} from "../shared/dto/index.ts";
import type { CategoryServiceContract } from "../services/catalog/CategoryService.ts";
import type { CopperValueServiceContract } from "../services/economy/CopperValueService.ts";
import type { ProductLikeState } from "../services/catalog/ProductLikeService.ts";
import type { ProductServiceContract } from "../services/catalog/product.types.ts";

type ProductRecord = Awaited<ReturnType<ProductServiceContract["listProducts"]>>[number];

type PriceHistoryEntry = Awaited<
    ReturnType<ProductServiceContract["getProductPriceHistory"]>
>[number];

type CategoryRecord = Awaited<ReturnType<CategoryServiceContract["listCategories"]>>[number];

export function toCategoryDto(category: CategoryRecord): CategoryDto {
    return { id: category.id, name: category.name };
}

export function toProductDto(product: ProductRecord): ProductDto {
    return {
        id: product.id,
        name: product.name,
        description: product.description,
        categoryId: product.category_id,
        category: toCategoryDto(product.category),
        unitPrice: product.unit_price.toFixed(2),
        stock: product.stock,
        imageUrl: product.image_url,
        likeCount: product.like,
        viewCount: product.vue,
    };
}

export function toProductPriceHistoryDto(entry: PriceHistoryEntry): ProductPriceHistoryDto {
    return {
        id: entry.id,
        price: entry.price,
        createdAt: entry.createdAt.toISOString(),
    };
}

export function toProductLikeDto(state: ProductLikeState): ProductLikeDto {
    return {
        productId: state.productId,
        likes: state.likes,
        liked: state.liked,
    };
}

export function toCopperValueDto(
    value: Awaited<ReturnType<CopperValueServiceContract["listValues"]>>["values"][number],
): CopperValueDto {
    return {
        id: value.id,
        value: value.value,
        trend: value.trend,
        date: value.date.toISOString(),
    };
}
