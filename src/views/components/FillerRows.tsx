/**
 * Lignes vides qui complètent la page du tableau pour garder sa hauteur. Avec `empty`, la
 * première ligne dit pourquoi le tableau est vide (aucun résultat, aucune commande…).
 */
export default function FillerRows({
    count,
    columns,
    empty,
}: {
    count: number;
    columns: number;
    empty?: string;
}) {
    const fillers = Array.from({ length: Math.max(0, count - (empty ? 1 : 0)) }, (_, index) => (
        <tr key={`filler-${index}`} className="admin-filler" aria-hidden="true">
            <td colSpan={columns} />
        </tr>
    ));
    if (!empty) return fillers;
    return [
        <tr key="empty" className="admin-empty-row">
            <td colSpan={columns}>{empty}</td>
        </tr>,
        ...fillers,
    ];
}
