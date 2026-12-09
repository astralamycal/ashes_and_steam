import Button from "./Button.tsx";

// Numéros affichés : première, dernière et trois pages autour de la courante, « … » pour le reste.
export function pageItems(page: number, pages: number): (number | "gap")[] {
    const start = Math.min(Math.max(page - 1, 1), Math.max(pages - 2, 1));
    const shown = new Set([1, pages]);
    for (let number = start; number < start + 3 && number <= pages; number++) shown.add(number);
    const sorted = [...shown].sort((a, b) => a - b);

    return sorted.flatMap((number, index) => {
        const gap = number - (sorted[index - 1] ?? number);
        // Un seul numéro manquant : autant l'afficher que le cacher derrière « … ».
        if (gap === 2) return [number - 1, number];
        return gap > 2 ? ["gap" as const, number] : [number];
    });
}

type PageNavProps = {
    page: number;
    pages: number;
    onChange: (page: number) => void;
};

export default function PageNav({ page, pages, onChange }: PageNavProps) {
    if (pages <= 1) return null;

    return (
        <nav className="page-nav" aria-label="Pagination">
            <p>
                Page {page} sur {pages}
            </p>
            <ul>
                <li>
                    <Button
                        variant="secondary"
                        aria-label="Page précédente"
                        disabled={page === 1}
                        onClick={() => onChange(page - 1)}
                    >
                        ‹
                    </Button>
                </li>
                {pageItems(page, pages).map((item, index) => (
                    <li key={item === "gap" ? `gap-${index}` : item}>
                        {item === "gap" ? (
                            <span aria-hidden="true">…</span>
                        ) : (
                            <Button
                                variant={item === page ? "primary" : "secondary"}
                                aria-label={`Page ${item}`}
                                aria-current={item === page ? "page" : undefined}
                                onClick={() => onChange(item)}
                            >
                                {item}
                            </Button>
                        )}
                    </li>
                ))}
                <li>
                    <Button
                        variant="secondary"
                        aria-label="Page suivante"
                        disabled={page === pages}
                        onClick={() => onChange(page + 1)}
                    >
                        ›
                    </Button>
                </li>
            </ul>
        </nav>
    );
}
