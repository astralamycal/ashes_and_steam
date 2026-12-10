/** Lignes vides qui complètent la page du tableau pour garder sa hauteur. */
export default function FillerRows({ count, columns }: { count: number; columns: number }) {
    return Array.from({ length: Math.max(0, count) }, (_, index) => (
        <tr key={`filler-${index}`} className="admin-filler" aria-hidden="true">
            <td colSpan={columns} />
        </tr>
    ));
}
