import { useEffect, useState } from "react";
import { Link, isRouteErrorResponse, useLocation, useRouteError } from "react-router";
import { ApiClientError } from "../api.ts";
import brokenGear from "../assets/images/error-broken-gear.svg";
import gauge from "../assets/images/error-gauge.svg";
import "../assets/styles/error.css";
import "../assets/styles/error-mobile.css";

const serverErrorText =
    "Le serveur a rencontré une erreur. Les mécaniciens de l’abri ont été prévenus ; réessayez dans quelques instants.";
// Un caractère toutes les 25 ms : la vitesse de frappe du terminal de la 404 (32 pas en 0,8 s).
const typingDelayMs = 25;

// Texte tapé caractère par caractère. La suite, encore invisible, occupe déjà sa place pour que
// le paragraphe ne change pas de hauteur ; le texte complet reste lu d'un bloc par les lecteurs d'écran.
function TypedText({ text }: { text: string }) {
    const [count, setCount] = useState(() =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : 0,
    );

    useEffect(() => {
        if (count >= text.length) return;
        const timer = setTimeout(() => setCount(count + 1), typingDelayMs);
        return () => clearTimeout(timer);
    }, [count, text.length]);

    return (
        <>
            <span className="visually-hidden">{text}</span>
            <span aria-hidden="true">
                {text.slice(0, count)}
                <span className="error-typed-rest">{text.slice(count)}</span>
            </span>
        </>
    );
}

// Sans erreur (route `*`, ressource introuvable) : 404. Avec une erreur de rendu ou d'API : 500.
export default function ErrorPage({ error }: { error?: unknown }) {
    const { pathname } = useLocation();
    const isNotFound = error === undefined || (isRouteErrorResponse(error) && error.status === 404);

    if (isNotFound) {
        return (
            <section className="error-page" aria-labelledby="error-title">
                <div className="error-screen">
                    <p className="error-code">404</p>
                    <img className="error-illustration" src={brokenGear} alt="" />
                    <h1 id="error-title">Cette galerie s’est effondrée.</h1>
                    <p className="error-lead">
                        La page demandée n’existe pas, ou elle a été ensevelie sous les cendres.
                    </p>
                    <p className="error-terminal">
                        <span>&gt; recherche de {pathname} ...</span>
                        <span>&gt; galerie introuvable · code 404</span>
                        <span>
                            &gt; itinéraire de secours disponible
                            <span className="error-cursor">_</span>
                        </span>
                    </p>
                </div>
                <p className="error-actions">
                    <Link className="button button-primary" to="/">
                        Retour à l’accueil
                    </Link>
                    <Link className="button button-secondary" to="/">
                        Aller au comptoir
                    </Link>
                    <Link className="button button-outline" to="/contact">
                        Signaler une galerie effondrée
                    </Link>
                </p>
                <nav className="error-popular" aria-label="Pages souvent cherchées">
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
        <section className="error-page error-page-server" aria-labelledby="error-title">
            <div className="error-screen">
                <p className="error-code">500</p>
                <div className="error-gauge">
                    <img src={gauge} alt="" />
                    <p>
                        <span className="error-gauge-label">Pression</span>{" "}
                        <span className="error-gauge-tag">ZONE ROUGE</span>
                    </p>
                </div>
                <h1 id="error-title">La chaudière est en surchauffe.</h1>
                <p className="error-lead">
                    <TypedText text={serverErrorText} />
                </p>
                {incidentId && (
                    <div className="error-incident">
                        <p className="error-incident-label">Identifiant d’incident</p>
                        <code>{incidentId}</code>
                        <p className="error-incident-note">
                            À communiquer si vous écrivez au bureau de poste.
                        </p>
                    </div>
                )}
            </div>
            <p className="error-actions">
                <button
                    type="button"
                    className="button button-primary"
                    onClick={() => window.location.reload()}
                >
                    Réessayer
                </button>
                <Link className="button button-secondary" to="/">
                    Retour à l’accueil
                </Link>
                <Link className="button button-outline" to="/contact">
                    Nous écrire
                </Link>
            </p>
            {incidentId && (
                <p className="error-log-note">
                    L’incident est inscrit en ERROR dans les logs avec cet identifiant.
                </p>
            )}
        </section>
    );
}

// Pour les `errorElement` : useRouteError exige un routeur à données, pas ErrorPage.
export function RouteErrorPage() {
    return <ErrorPage error={useRouteError() ?? undefined} />;
}
