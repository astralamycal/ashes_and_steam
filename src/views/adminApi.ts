import { useState } from "react";
import { ApiClientError } from "./api.ts";
import type {
    AdminOrderDto,
    AdminUserDto,
    AirStatusDto,
    DecreeDto,
    EventDto,
    PromoCodeDto,
    VoteSummaryDto,
} from "../shared/dto/index.ts";

export type AdminUser = AdminUserDto;
export type AdminOrder = AdminOrderDto;
export type PromoCode = PromoCodeDto;
export type Decree = DecreeDto;
export type CalendarEvent = EventDto;
export type AirStatus = AirStatusDto;
export type VoteSummary = VoteSummaryDto;

// Réponses des routes d'administration. Les montants arrivent en chaînes (Decimal Prisma).
export const roleLabels = { User: "Utilisateur", Editor: "Éditeur", Admin: "Admin" } as const;

export const orderStatusLabels = {
    PENDING: "En attente",
    PAID: "Payée",
    FAILED: "Échouée",
    CANCELED: "Annulée",
} as const;

export const eventTypes = {
    RAVITAILLEMENT: "Ravitaillement",
    MAINTENANCE: "Maintenance",
    COUVRE_FEU: "Couvre-feu",
    AUTRE: "Autre",
} as const;

export const formatDate = (date: string) =>
    new Date(date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

// Le serveur répond en anglais : le message affiché dépend du statut et du code d'erreur.
export function adminErrorMessage(error: unknown, fallback: string) {
    if (!(error instanceof ApiClientError)) return fallback;
    if (error.status === 401) return "Connectez-vous pour continuer.";
    if (error.status === 403) return "Vous n'avez pas les droits pour cette action.";
    if (error.code === "VALIDATION_ERROR") return "Valeurs refusées : vérifiez les champs saisis.";
    if (error.code === "NETWORK_ERROR") return "Serveur injoignable. Réessayez dans un instant.";
    return fallback;
}

// Lance une requête d'écriture : recharge la page en cas de succès, garde l'erreur sinon.
export function useAdminAction(onDone: () => void) {
    const [error, setError] = useState<string>();

    async function run(request: () => Promise<unknown>, fallback: string) {
        setError(undefined);
        try {
            await request();
            onDone();
            return true;
        } catch (caught) {
            setError(adminErrorMessage(caught, fallback));
            return false;
        }
    }

    return { error, run };
}
