import { useEffect, useRef, useState } from "react";
import { fitCards } from "../utils/cardGrid.ts";

// Nombre de cartes qui tiennent dans la zone de la liste, sans ascenseur.
// `fit` reste indéfini sur mobile, où la page défile normalement.
export function useCardFit(hasItems: boolean) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<number>();

    useEffect(() => {
        const box = scrollRef.current;
        if (!box) return;
        const measure = () => {
            const list = box.firstElementChild;
            const card = list?.firstElementChild;
            if (!list || !(card instanceof HTMLElement)) return;
            // Mobile : la page défile normalement, le nombre d'articles par page est fixe.
            if (window.matchMedia("(max-width: 767px)").matches) {
                if (list instanceof HTMLElement) {
                    list.style.removeProperty("--columns");
                    list.style.removeProperty("--card-height");
                }
                setFit(undefined);
                return;
            }
            const style = getComputedStyle(list);
            const top = parseFloat(style.marginTop) || 0;
            // Grand écran : colonnes et hauteur de carte calculées pour remplir la zone.
            const fitted = fitCards({
                width: box.clientWidth,
                // 1 px de marge : les arrondis feraient apparaître l'ascenseur.
                height: box.clientHeight - top - 1,
                gapX: parseFloat(style.columnGap) || 0,
                gapY: parseFloat(style.rowGap) || 0,
            });
            if (fitted && list instanceof HTMLElement) {
                list.style.setProperty("--columns", String(fitted.columns));
                list.style.setProperty("--card-height", `${fitted.cardHeight}px`);
                setFit(fitted.columns * fitted.rows);
                return;
            }
            if (list instanceof HTMLElement) {
                list.style.removeProperty("--columns");
                list.style.removeProperty("--card-height");
            }
            const columns = style.gridTemplateColumns.split(" ").length;
            const gap = parseFloat(style.rowGap) || 0;
            const rows = Math.floor((box.clientHeight - top + gap) / (card.offsetHeight + gap));
            // Une rangée au minimum : sur un écran très bas, la liste défile en dernier recours.
            setFit(columns * Math.max(1, rows));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        // La hauteur d'une carte peut changer sans que la zone bouge (police, image chargée).
        if (box.firstElementChild) observer.observe(box.firstElementChild);
        return () => observer.disconnect();
    }, [hasItems]);

    return { scrollRef, fit };
}
