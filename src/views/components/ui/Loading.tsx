import "../../assets/styles/loading.css";

// Rouage de la charte (« Kit d'interface ») qui tourne pendant un chargement.
export default function Loading({
    label = "Chargement…",
    className = "",
}: {
    label?: string;
    className?: string;
}) {
    return (
        <p className={`loading${className ? ` ${className}` : ""}`} role="status">
            <span className="loading-gear" aria-hidden="true" />
            {label}
        </p>
    );
}
