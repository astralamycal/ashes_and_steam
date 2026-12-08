export interface PromoCodeDto {
    id: number;
    code: string;
    discount: string;
    expiration: string;
    active: boolean;
}

export type ValidatedPromoCodeDto = Omit<PromoCodeDto, "active">;
