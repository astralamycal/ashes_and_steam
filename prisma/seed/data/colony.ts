import { EventType } from "../../../generated/prisma/enums.ts";

export const events = [
    {
        title: "Ravitaillement du dépôt nord",
        type: EventType.RAVITAILLEMENT,
        date: new Date("2026-12-08T08:00:00.000Z"),
    },
    {
        title: "Maintenance de la chaudière 3",
        type: EventType.MAINTENANCE,
        date: new Date("2026-12-10T09:00:00.000Z"),
    },
    {
        title: "Couvre-feu du pont inférieur",
        type: EventType.COUVRE_FEU,
        date: new Date("2026-12-12T20:00:00.000Z"),
    },
    {
        title: "Rassemblement de la halle du marché",
        type: EventType.AUTRE,
        date: new Date("2026-12-14T15:00:00.000Z"),
    },
];

export const decrees = [
    {
        title: "Rationner la réserve de charbon d'urgence",
        description:
            "Réserver le charbon pour la chaudière et l'infirmerie jusqu'à la prochaine livraison.",
        expiration: new Date("2027-01-15T23:59:59.000Z"),
        open: true,
    },
    {
        title: "Fermer le tunnel de service est",
        description:
            "Le tunnel de service est reste fermé en attendant les réparations structurelles.",
        expiration: new Date("2026-11-30T23:59:59.000Z"),
        open: false,
    },
];

// Trente jours de cours, en légère hausse avec une oscillation, pour remplir le graphique.
export const copperValues = Array.from({ length: 30 }, (_, index) => {
    const day = new Date();
    day.setUTCHours(12, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - (29 - index));

    const value = 18.2 + index * 0.035 + Math.sin(index * 0.8) * 0.22;
    const previousValue =
        index === 0 ? value : 18.2 + (index - 1) * 0.035 + Math.sin((index - 1) * 0.8) * 0.22;

    return {
        value: value.toFixed(2),
        trend: (value - previousValue).toFixed(2),
        date: day,
    };
});
