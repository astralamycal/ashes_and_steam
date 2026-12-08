import type {
    CartItemDto,
    CategoryDto,
    CopperValueDto,
    OrderDto,
    OrderItemDto,
    ProductDto,
    PublicUser,
    ValidatedPromoCodeDto,
} from "../shared/dto/index.ts";

// Réponses de l'API boutique. Les champs facultatifs ne sont pas encore tous renvoyés.
export type Category = CategoryDto;

export type Product = ProductDto & {
    // Variation du prix sur 24 h, en %.
    trend?: number;
    likedByMe?: boolean;
};

export type CopperValue = Pick<CopperValueDto, "value" | "trend">;

// GET /api/cart. Le stock et la catégorie des lignes ne sont pas encore renvoyés.
export type CartLine = CartItemDto & {
    stock?: number;
    category?: Category;
};

export type Cart = { items: CartLine[]; total: string };

// POST /api/promo-codes/validate : remise en montant fixe de cuivre.
export type Promo = ValidatedPromoCodeDto;

export type PurchaseLine = OrderItemDto;

// GET et POST /api/transactions.
export type Purchase = OrderDto;

// GET /api/me : profil du compte connecté, le solde arrive en chaîne (Decimal Prisma).
export type Me = { id: number; role: string; wallet: string; username: string; email: string };
