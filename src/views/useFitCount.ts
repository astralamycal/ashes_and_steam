import { useCallback, useState } from "react";

// Combien d'éléments (`selector`) tiennent dans la boîte sans défilement, recalculé quand la
// fenêtre change de taille, comme le tableau de l'éditeur. La boîte doit avoir une hauteur
// fixée par la page (flex: 1 et min-height: 0). Les éléments déjà affichés servent d'étalon :
// hauteur d'une rangée et nombre d'éléments par rangée (grilles de cartes).
// Quand `scrolling` correspond (mobile par défaut), la page défile : on garde `fallback`.
// `reserve` : hauteur à laisser libre en bas de la boîte (un bloc placé sous la liste).
export function useFitCount(
    fallback: number,
    selector = "tbody tr",
    minimum = 1,
    scrolling = "(max-width: 767px)",
    reserve = 0,
) {
    const [count, setCount] = useState(fallback);

    const ref = useCallback(
        (box: HTMLElement | null) => {
            if (!box) return;
            const measure = () => {
                if (window.matchMedia(scrolling).matches) {
                    setCount(fallback);
                    return;
                }
                // Une ligne dépliée (détail ouvert) fausserait la hauteur d'une rangée.
                if (box.querySelector("details[open]")) return;
                const items = [...box.querySelectorAll<HTMLElement>(selector)];
                if (items.length === 0) return;
                const top = items[0].getBoundingClientRect().top;
                const perRow = items.filter(
                    (item) => item.getBoundingClientRect().top === top,
                ).length;
                const next = items.find((item) => item.getBoundingClientRect().top > top);
                const step = next
                    ? next.getBoundingClientRect().top - top
                    : items[0].getBoundingClientRect().height;
                const bottom = parseFloat(getComputedStyle(box).paddingBottom) || 0;
                const space = box.getBoundingClientRect().bottom - bottom - reserve - top;
                const rows = Math.floor((space + (step - items[0].offsetHeight)) / step);
                setCount(Math.max(minimum, rows * perRow));
            };
            const resize = new ResizeObserver(measure);
            resize.observe(box);
            // Les éléments arrivent après le chargement : on mesure dès qu'ils apparaissent.
            const mutation = new MutationObserver(measure);
            mutation.observe(box, { childList: true, subtree: true });
            return () => {
                resize.disconnect();
                mutation.disconnect();
            };
        },
        [fallback, selector, minimum, scrolling, reserve],
    );

    return [ref, count] as const;
}
