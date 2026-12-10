import type { ReactNode } from "react";

type PaginationProps = {
    total: number;
    limit: number;
    offset: number;
    onChange: (offset: number) => void;
    // Nom de ce qui est compté (« Habitants 1 à 6 sur 128 »).
    noun: string;
    // Légende à droite du pied de tableau.
    children?: ReactNode;
};

const WINDOW = 5;

export default function Pagination({
    total,
    limit,
    offset,
    onChange,
    noun,
    children,
}: PaginationProps) {
    const pageCount = Math.max(1, Math.ceil(total / limit));
    const current = Math.floor(offset / limit);
    const first = Math.min(
        Math.max(0, current - Math.floor(WINDOW / 2)),
        Math.max(0, pageCount - WINDOW),
    );
    const pages = Array.from({ length: Math.min(WINDOW, pageCount) }, (_, index) => first + index);
    const goTo = (page: number) => onChange(Math.min(Math.max(page, 0), pageCount - 1) * limit);

    return (
        <div className="admin-table-footer">
            <p role="status">
                {total === 0
                    ? "Aucun résultat."
                    : `${noun} ${offset + 1} à ${Math.min(offset + limit, total)} sur ${total}`}
            </p>
            <nav aria-label="Pagination" className="admin-pager">
                <button
                    type="button"
                    aria-label="Page précédente"
                    disabled={current === 0}
                    onClick={() => goTo(current - 1)}
                >
                    ‹
                </button>
                {pages.map((page) => (
                    <button
                        key={page}
                        type="button"
                        aria-label={`Page ${page + 1}`}
                        aria-current={page === current ? "page" : undefined}
                        onClick={() => goTo(page)}
                    >
                        {page + 1}
                    </button>
                ))}
                <button
                    type="button"
                    aria-label="Page suivante"
                    disabled={current >= pageCount - 1}
                    onClick={() => goTo(current + 1)}
                >
                    ›
                </button>
            </nav>
            {children && <p>{children}</p>}
        </div>
    );
}
