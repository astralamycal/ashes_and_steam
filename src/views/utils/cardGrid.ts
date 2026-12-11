type Area = { width: number; height: number; gapX: number; gapY: number };

// Cartes presque carrées : ni plus basses que minHeight (les textes et 48 px d'image ne tiendraient plus),
// ni plus hautes que maxHeight, avec un rapport largeur/hauteur compris entre 0,85 et 1,25.
const minHeight = 190;
const maxHeight = 420;
const minRatio = 0.85;
const maxRatio = 1.25;
// Nombre d'articles visé : au-delà, on préfère des cartes plus grandes.
const target = 8;

// Choisit colonnes et rangées pour remplir `area` sans défilement : au moins `target` cartes si la place
// le permet, puis les plus grandes cartes possibles.
// Renvoie `undefined` si aucune disposition ne convient (zone trop petite).
export function fitCards({ width, height, gapX, gapY }: Area) {
    let best: { columns: number; rows: number; cardHeight: number; cardWidth: number } | undefined;

    for (let rows = 1; rows <= 6; rows++) {
        const cardHeight = (height - (rows - 1) * gapY) / rows;
        if (cardHeight < minHeight || cardHeight > maxHeight) continue;

        for (let columns = 1; columns <= 10; columns++) {
            const cardWidth = (width - (columns - 1) * gapX) / columns;
            const ratio = cardWidth / cardHeight;
            if (ratio < minRatio || ratio > maxRatio) continue;

            const shown = Math.min(columns * rows, target);
            const bestShown = best ? Math.min(best.columns * best.rows, target) : 0;
            const better =
                !best ||
                shown > bestShown ||
                (shown === bestShown && cardHeight > best.cardHeight) ||
                (cardHeight === best.cardHeight && cardWidth > best.cardWidth);
            if (better) best = { columns, rows, cardHeight, cardWidth };
        }
    }

    return best;
}
