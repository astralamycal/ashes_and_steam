import { Link } from "react-router";
import { profile } from "../mocks/profile.ts";

export default function ProfilePage() {
    return (
        <section className="profile">
            <h1>My profile</h1>
            <p className="profile-avatar" aria-hidden="true">
                {profile.username.charAt(0).toUpperCase()}
            </p>
            <dl className="profile-details">
                <dt>Username</dt>
                <dd>{profile.username}</dd>
                <dt>E-mail address</dt>
                <dd>{profile.email}</dd>
                <dt>Role</dt>
                <dd>{profile.role}</dd>
                <dt>Copper balance</dt>
                <dd className="profile-balance">{profile.wallet} copper</dd>
                <dt>Two-factor authentication</dt>
                <dd className="profile-two-factor">
                    {profile.twoFactorEnabled ? "Enabled" : "Disabled"}
                </dd>
            </dl>
            <ul className="profile-actions">
                <li>
                    <Link to="/profile/edit">Edit my profile</Link>
                </li>
                <li>
                    <Link to="/profile/purchases">My purchases</Link>
                </li>
            </ul>
        </section>
    );
}
