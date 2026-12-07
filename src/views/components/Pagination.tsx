import Button from "./Button.tsx";

type PaginationProps = {
    total: number;
    limit: number;
    offset: number;
    onChange: (offset: number) => void;
};

export default function Pagination({ total, limit, offset, onChange }: PaginationProps) {
    return (
        <nav aria-label="Pagination">
            <p role="status">
                {total === 0
                    ? "Aucun résultat."
                    : `${offset + 1} à ${Math.min(offset + limit, total)} sur ${total}`}
            </p>
            <Button
                variant="secondary"
                disabled={offset === 0}
                onClick={() => onChange(Math.max(0, offset - limit))}
            >
                Précédent
            </Button>
            <Button
                variant="secondary"
                disabled={offset + limit >= total}
                onClick={() => onChange(offset + limit)}
            >
                Suivant
            </Button>
        </nav>
    );
}
