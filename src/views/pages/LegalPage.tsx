import { Link } from "react-router";

// Contenu statique : « [à compléter] » marque ce que l'équipe doit encore renseigner.
export default function LegalPage() {
    return (
        <section>
            <h1>Mentions légales</h1>

            <h2>Éditeur du site</h2>
            <p>
                Ashes &amp; Steam est un projet pédagogique (projet CODA) édité par l'équipe du
                projet. Responsable de la publication : [à compléter].
            </p>

            <h2>Hébergeur</h2>
            <p>Nom : [à compléter]. Adresse : [à compléter].</p>

            <h2>Données collectées</h2>
            <p>Données collectées : [à compléter]. Durée de conservation : [à compléter].</p>

            <h2>Vos droits</h2>
            <p>
                Vous pouvez demander l'export de vos données ou la suppression de votre compte en
                nous écrivant via la page <Link to="/contact">Nous écrire</Link>.
            </p>

            <h2>Cookies</h2>
            <p>
                Le site n'utilise qu'un seul cookie, un cookie de session strictement nécessaire à
                votre connexion. À ce titre, il ne requiert pas votre consentement.
            </p>
        </section>
    );
}
