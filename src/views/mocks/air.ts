// Données fictives. Le back temps réel enverra le taux de soufre par WebSocket.
export const SULFUR_THRESHOLD = 80;

export const airReadings = {
    normal: { sulfur: 38 },
    alert: { sulfur: 86 },
};

// Remplacer par airReadings.alert pour voir l'Alerte Rouge.
export const currentReading = airReadings.alert;

export const isRedAlert = (sulfur: number) => sulfur > SULFUR_THRESHOLD;
