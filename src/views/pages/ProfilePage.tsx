import { Link } from "react-router";
import { profile } from "../mocks/profile.ts";
import { formatCopper } from "../money.ts";

export default function ProfilePage() {
    return (
        <section className="profile">
            <h1>Mon profil</h1>
            <p className="profile-avatar" aria-hidden="true">
                {profile.username.charAt(0).toUpperCase()}
            </p>
            <dl className="profile-details">
                <dt>Nom d'utilisateur</dt>
                <dd>{profile.username}</dd>
                <dt>Adresse e-mail</dt>
                <dd>{profile.email}</dd>
                <dt>Rôle</dt>
                <dd>{profile.role}</dd>
                <dt>Solde en cuivre</dt>
                <dd className="profile-balance">{formatCopper(profile.wallet.toFixed(2))}</dd>
                <dt>Double authentification</dt>
                <dd className="profile-two-factor">
                    {profile.twoFactorEnabled ? "Activée" : "Désactivée"}
                </dd>
            </dl>
            <ul className="profile-actions">
                <li>
                    <Link to="/profile/edit">Modifier mon profil</Link>
                </li>
                <li>
                    <Link to="/profile/purchases">Mes achats</Link>
                </li>
            </ul>
        </section>
    );
}
