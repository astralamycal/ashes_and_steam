import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { roleLabels } from "../../api/adminApi.ts";
import { ApiClientError, api } from "../../api/api.ts";
import { formatCopper } from "../../utils/money.ts";
import "../../assets/styles/profile.css";
import "../../assets/styles/profile-mobile.css";

type ProfileData = {
    username: string | null;
    email: string | null;
    role: string;
    balance: string | null;
    twoFactorEnabled: boolean | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function parseProfile(value: unknown): ProfileData {
    if (!isRecord(value) || typeof value.role !== "string") {
        throw new Error("The profile response is invalid.");
    }

    const balanceValue = value.wallet;
    const balance =
        (typeof balanceValue === "number" || typeof balanceValue === "string") &&
        String(balanceValue).trim() !== "" &&
        Number.isFinite(Number(balanceValue))
            ? String(balanceValue)
            : null;

    return {
        username: typeof value.username === "string" ? value.username : null,
        email: typeof value.email === "string" ? value.email : null,
        role: value.role,
        balance,
        twoFactorEnabled:
            typeof value.twoFactorEnabled === "boolean" ? value.twoFactorEnabled : null,
    };
}

export async function loadProfile(redirectTo: (path: string) => void) {
    try {
        const response = await api<unknown>("/me");
        const source = isRecord(response) && isRecord(response.user) ? response.user : response;

        const profile = parseProfile(source);
        if (profile.role === "Guest") {
            redirectTo("/login");
            return null;
        }

        return profile;
    } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
            redirectTo("/login");
            return null;
        }

        throw error;
    }
}

export function ProfileDetails({ profile }: { profile: ProfileData }) {
    const initial = profile.username?.charAt(0).toUpperCase() || "?";
    const role = roleLabels[profile.role as keyof typeof roleLabels] ?? profile.role;

    return (
        <section className="profile-page profile">
            <h1>Mon profil</h1>
            <div className="profile-avatar">
                <div className="profile-avatar-square">
                    <p aria-hidden="true">{initial}</p>
                </div>
                <p className="profile-role">Rôle : {role}</p>
            </div>
            <dl className="profile-block profile-identity">
                <dt>Nom d’utilisateur</dt>
                <dd>{profile.username ?? "Non disponible"}</dd>
                <dt>E-mail</dt>
                <dd>{profile.email ?? "Non disponible"}</dd>
            </dl>
            <section className="profile-block profile-copper">
                <h2>Solde de cuivre</h2>
                <p>{profile.balance === null ? "Non disponible" : formatCopper(profile.balance)}</p>
            </section>
            <section className="profile-block profile-2fa">
                <h2>Double authentification</h2>
                <p className={profile.twoFactorEnabled ? "profile-on" : undefined}>
                    {profile.twoFactorEnabled === null
                        ? "Non renseignée"
                        : profile.twoFactorEnabled
                          ? "Activée"
                          : "Désactivée"}
                </p>
            </section>
            <nav aria-label="Pages du profil" className="profile-links">
                <Link className="profile-button profile-button-gold" to="/profile/edit">
                    Modifier mon profil
                </Link>
                <Link className="profile-button" to="/profile/purchases">
                    Mes achats
                </Link>
            </nav>
        </section>
    );
}

export default function ProfilePage() {
    const navigate = useNavigate();
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let isMounted = true;

        loadProfile((path) => {
            if (isMounted) {
                navigate(path, { replace: true });
            }
        })
            .then((currentProfile) => {
                if (isMounted && currentProfile) {
                    setProfile(currentProfile);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setError(true);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [navigate]);

    if (error) {
        return <p role="alert">Impossible de charger votre profil.</p>;
    }

    if (!profile) {
        return <p role="status">Chargement du profil…</p>;
    }

    return <ProfileDetails profile={profile} />;
}
