import { Link, isRouteErrorResponse, useLocation, useRouteError } from "react-router";
import { ApiClientError } from "../api.ts";
import "../assets/styles/error.css";

// Sans erreur (route `*`, ressource introuvable) : 404. Avec une erreur de rendu ou d'API : 500.
export default function ErrorPage({ error }: { error?: unknown }) {
    const { pathname } = useLocation();
    const isNotFound = error === undefined || (isRouteErrorResponse(error) && error.status === 404);

    if (isNotFound) {
        return (
            <section className="error-page" aria-labelledby="error-title">
                <p className="error-code">404</p>
                <h1 id="error-title">Cette galerie s’est effondrée.</h1>
                <p>La page demandée n’existe pas, ou elle a été ensevelie sous les cendres.</p>
                <p className="error-terminal">
                    &gt; recherche de {pathname} ...
                    <br />
                    &gt; galerie introuvable · code 404
                    <br />
                    &gt; itinéraire de secours disponible_
                </p>
                <p>
                    <Link to="/">Retour à l’accueil</Link> <Link to="/">Aller au comptoir</Link>{" "}
                    <Link to="/contact">Signaler une galerie effondrée</Link>
                </p>
                <nav aria-label="Pages souvent cherchées">
                    <p>Pages souvent cherchées :</p>
                    <ul>
                        <li>
                            <Link to="/votes">Votes</Link>
                        </li>
                        <li>
                            <Link to="/survivors">Journal</Link>
                        </li>
                        <li>
                            <Link to="/air-quality">Qualité de l’air</Link>
                        </li>
                        <li>
                            <Link to="/contact">Nous écrire</Link>
                        </li>
                    </ul>
                </nav>
            </section>
        );
    }

    // Fourni par l'API sur une 500 ; absent tant que le back ne le renvoie pas.
    const incidentId = error instanceof ApiClientError ? error.incidentId : undefined;

    return (
        <section className="error-page" aria-labelledby="error-title">
            <p className="error-code">500</p>
            <h1 id="error-title">La chaudière est en surchauffe.</h1>
            <p>
                Le serveur a rencontré une erreur. Les mécaniciens de l’abri ont été prévenus ;
                réessayez dans quelques instants.
            </p>
            <p className="error-terminal">Pression : ZONE ROUGE</p>
            {incidentId && (
                <>
                    <p>
                        Identifiant d’incident : <code>{incidentId}</code>
                    </p>
                    <p>À communiquer si vous écrivez au bureau de poste.</p>
                    <p>L’incident est inscrit en ERROR dans les logs avec cet identifiant.</p>
                </>
            )}
            <p>
                <button type="button" onClick={() => window.location.reload()}>
                    Réessayer
                </button>{" "}
                <Link to="/">Retour à l’accueil</Link> <Link to="/contact">Nous écrire</Link>
            </p>
        </section>
    );
}

// Pour les `errorElement` : useRouteError exige un routeur à données, pas ErrorPage.
export function RouteErrorPage() {
    return <ErrorPage error={useRouteError() ?? undefined} />;
}
