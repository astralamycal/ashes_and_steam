import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../api.ts";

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
        const response = await api<unknown>("/auth/me");
        if (!isRecord(response) || !isRecord(response.user)) {
            throw new Error("The profile response is invalid.");
        }

        const profile = parseProfile(response.user);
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

    return (
        <section>
            <h1>My profile</h1>
            <section aria-label="Identity">
                <p aria-hidden="true">{initial}</p>
                <dl>
                    <dt>Role</dt>
                    <dd>{profile.role}</dd>
                    <dt>Username</dt>
                    <dd>{profile.username ?? "Not available"}</dd>
                    <dt>Email</dt>
                    <dd>{profile.email ?? "Not available"}</dd>
                </dl>
            </section>
            <section aria-label="Account details">
                <dl>
                    <dt>Copper balance</dt>
                    <dd>{profile.balance === null ? "Not available" : `${profile.balance} Cu`}</dd>
                    <dt>Two-factor authentication</dt>
                    <dd>
                        {profile.twoFactorEnabled === null
                            ? "Not provided"
                            : profile.twoFactorEnabled
                              ? "Enabled"
                              : "Disabled"}
                    </dd>
                </dl>
            </section>
            <nav aria-label="Profile pages">
                <ul>
                    <li>
                        <Link to="/profile/edit">Edit my profile</Link>
                    </li>
                    <li>
                        <Link to="/profile/purchases">My purchases</Link>
                    </li>
                </ul>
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
        return <p role="alert">Unable to load your profile.</p>;
    }

    if (!profile) {
        return <p role="status">Loading profile…</p>;
    }

    return <ProfileDetails profile={profile} />;
}
