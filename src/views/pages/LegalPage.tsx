import { Link } from "react-router";
import "../assets/styles/legal.css";

// Sommaire : ancre et titre de chaque section, dans l'ordre du texte.
const sections = [
    ["legal-editor", "Éditeur du site"],
    ["legal-host", "Hébergeur"],
    ["legal-data", "Données collectées"],
    ["legal-rights", "Vos droits"],
    ["legal-cookies", "Cookies"],
];

// Contenu statique : « [à compléter] » marquerait ce que l'équipe doit encore renseigner.
export default function LegalPage() {
    return (
        <section className="legal">
            <h1>Mentions légales</h1>
            <p className="legal-subtitle">
                Mentions légales et politique de confidentialité (RGPD)
            </p>
            <nav className="legal-summary" aria-labelledby="legal-summary-title">
                <h2 id="legal-summary-title">Sommaire</h2>
                <ol>
                    {sections.map(([id, title]) => (
                        <li key={id}>
                            <a href={`#${id}`}>{title}</a>
                        </li>
                    ))}
                </ol>
            </nav>
            <div className="legal-content">
                <h2 id="legal-editor">Éditeur du site</h2>
                <p>
                    Ashes &amp; Steam est un projet pédagogique (projet CODA) édité par l'équipe du
                    projet. Responsable de la publication : Maxime Maillary.
                </p>

                <h2 id="legal-host">Hébergeur</h2>
                <p>Nom : Hébergement local</p>

                <h2 id="legal-data">Données collectées</h2>
                <p>
                    Le site conserve votre pseudo, votre adresse e-mail, votre mot de passe (haché,
                    jamais en clair), votre solde de cuivre, votre panier, vos commandes, vos votes,
                    vos likes, vos messages et vos notes de quart, ainsi que le journal des actions
                    qui vous concernent.
                </p>
                <p>
                    Ces données sont conservées tant que votre compte existe, puis supprimées avec
                    lui.
                </p>

                <h2 id="legal-rights">Vos droits</h2>
                <p>
                    Vous pouvez télécharger vos données ou supprimer votre compte depuis{" "}
                    <Link to="/profile/edit">la page de modification de votre profil</Link> (un code
                    de confirmation vous est envoyé par e-mail). Pour toute autre demande,
                    écrivez-nous via la page <Link to="/contact">Nous écrire</Link>.
                </p>

                <h2 id="legal-cookies">Cookies</h2>
                <p>
                    Le site n'utilise qu'un seul cookie, un cookie de session strictement nécessaire
                    à votre connexion. À ce titre, il ne requiert pas votre consentement.
                </p>
            </div>
        </section>
    );
}
