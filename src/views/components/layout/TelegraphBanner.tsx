import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { AirStatusDto } from "../../../shared/dto/index.ts";

// Vitesse du défilement en pixels par seconde : la même sur tous les écrans.
const SPEED = 60;

// Bandeau télégraphe de la maquette : pleine largeur, tout en haut, rouge pendant l'alerte.
// Le texte défile de droite à gauche comme un bandeau de chaîne d'information.
// Un clic mène à la page Qualité de l'air.
export default function TelegraphBanner({ airStatus }: { airStatus?: AirStatusDto }) {
    const text = useRef<HTMLSpanElement>(null);
    const alert = airStatus?.alert === true;
    const message = airStatus?.alert
        ? `ALERTE ROUGE — taux de soufre à ${airStatus.level} % : restez à l’abri, ventes d’eau suspendues`
        : airStatus
          ? `TÉLÉGRAPHE — Air : ${airStatus.level} % de soufre`
          : "TÉLÉGRAPHE — En attente de transmission";

    // Le texte part du bord droit et sort à gauche : la durée suit la distance parcourue.
    useEffect(() => {
        const element = text.current;
        if (!element?.parentElement) return;
        const update = () =>
            element.style.setProperty("--ticker-duration", `${element.offsetWidth / SPEED}s`);
        const observer = new ResizeObserver(update);
        observer.observe(element);
        observer.observe(element.parentElement);
        return () => observer.disconnect();
    }, [message]);

    return (
        <Link
            to="/air-quality"
            className={alert ? "telegraph-banner is-alert" : "telegraph-banner"}
        >
            <span ref={text} className="telegraph-banner-text" role={alert ? "alert" : undefined}>
                {message}
            </span>
        </Link>
    );
}
