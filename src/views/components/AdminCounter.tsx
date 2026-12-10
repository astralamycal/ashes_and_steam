// Sans donnée (pas encore de route ou chargement raté), le compteur affiche « N/A ».
export default function AdminCounter({
    label,
    value,
    delta,
    className = "",
}: {
    label: string;
    value?: string | number;
    delta?: string;
    className?: string;
}) {
    return (
        <div className={`admin-plate admin-counter ${className}`}>
            <p className="admin-counter-label">
                {label}
                {delta && <span className="admin-counter-delta">{delta}</span>}
            </p>
            <p className="admin-screen admin-counter-value">{value ?? "N/A"}</p>
        </div>
    );
}
