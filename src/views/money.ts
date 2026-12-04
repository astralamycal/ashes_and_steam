// L'API renvoie les montants en texte à deux décimales ("42.00").
export const formatCopper = (amount: string) => `${amount.replace(/\.00$/, "")} CPR`;

// En centimes : un nombre à virgule fausserait les totaux.
export const lineTotal = (unitPrice: string, quantity: number) =>
    ((Math.round(Number(unitPrice) * 100) * quantity) / 100).toFixed(2);
