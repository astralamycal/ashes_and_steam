// Le back renvoie "12.5" ou "24" : au plus deux décimales, virgule française, unité « Cu ».
export const formatCopper = (amount: string) =>
    `${String(Number(Number(amount).toFixed(2))).replace(".", ",")} Cu`;

// En centimes : un nombre à virgule fausserait les totaux.
export const toCents = (amount: string) => Math.round(Number(amount) * 100);
export const fromCents = (cents: number) => (cents / 100).toFixed(2);

export const lineTotal = (unitPrice: string, quantity: number) =>
    fromCents(toCents(unitPrice) * quantity);

// Pourcentage signé à la française : « +3,1 % », « −1,2 % ».
export const formatPercent = (value: number, digits = 1) =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits).replace(".", ",")} %`;

export const orderNumber = (id: number) => String(id).padStart(4, "0");

// La remise est un montant fixe, jamais supérieur au sous-total.
export const discountOf = (subtotal: string, promo?: { discount: string }) =>
    fromCents(Math.min(toCents(promo?.discount ?? "0"), toCents(subtotal)));
