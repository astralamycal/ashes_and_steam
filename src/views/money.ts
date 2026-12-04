// L'API renvoie les montants en texte à deux décimales ("42.00").
export const formatCopper = (amount: string) => `${amount.replace(/\.00$/, "")} CPR`;
