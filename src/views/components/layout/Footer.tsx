import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/api.ts";

export default function Footer() {
    const [apiStatus, setApiStatus] = useState("…");

    useEffect(() => {
        // Appel de test de l'API (permet de vérifier le proxy Vite).
        api<{ status: string }>("/health")
            .then(({ status }) => setApiStatus(status))
            .catch((error: Error) => setApiStatus(error.message));
    }, []);

    return (
        <footer className="layout-footer">
            <small>Ashes &amp; Steam · API : {apiStatus}</small>
            <nav aria-label="Pied de page">
                <Link to="/legal">Mentions légales</Link>
            </nav>
        </footer>
    );
}
