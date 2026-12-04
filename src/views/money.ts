// L'API renvoie les montants en texte à deux décimales ("42.00").
export const formatCopper = (amount: string) => `${amount.replace(/\.00$/, "")} CPR`;

// En centimes : un nombre à virgule fausserait les totaux.
export const toCents = (amount: string) => Math.round(Number(amount) * 100);
export const fromCents = (cents: number) => (cents / 100).toFixed(2);

export const lineTotal = (unitPrice: string, quantity: number) =>
    fromCents(toCents(unitPrice) * quantity);

export const orderNumber = (id: number) => String(id).padStart(4, "0");
