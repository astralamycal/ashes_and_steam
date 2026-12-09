import type { AirStatusDto } from "../../shared/dto/index.ts";

// Bandeau télégraphe de la maquette : pleine largeur, tout en haut, rouge pendant l'alerte.
export default function TelegraphBanner({ airStatus }: { airStatus?: AirStatusDto }) {
    if (airStatus?.alert) {
        return (
            <p className="telegraph-banner is-alert" role="alert">
                ALERTE ROUGE — taux de soufre à {airStatus.level} % : restez à l’abri, ventes d’eau
                suspendues
            </p>
        );
    }

    return (
        <p className="telegraph-banner">
            {airStatus
                ? `TÉLÉGRAPHE — Air : ${airStatus.level} % de soufre`
                : "TÉLÉGRAPHE — En attente de transmission"}
        </p>
    );
}
