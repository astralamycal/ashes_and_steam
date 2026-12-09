import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../api.ts";
import { loadCurrentUser } from "../auth.ts";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Message from "../components/Message.tsx";
import Modal from "../components/Modal.tsx";

const confirmations = {
    export: { title: "Télécharger mes données", button: "Confirmer le téléchargement" },
    delete: { title: "Supprimer mon compte", button: "Supprimer définitivement" },
};

type EditableProfile = {
    username: string;
    email: string;
};

type PageMessage = {
    variant: "success" | "error";
    text: string;
};

function isSessionAuthenticationError(error: unknown): error is ApiClientError {
    return (
        error instanceof ApiClientError && error.status === 401 && error.code === "UNAUTHENTICATED"
    );
}

export async function loadEditableProfile(redirectTo: (path: string) => void) {
    const user = await loadCurrentUser(redirectTo);
    if (!user) {
        return null;
    }

    try {
        const profile = await api<EditableProfile>("/me");
        return { username: profile.username, email: profile.email };
    } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
            redirectTo("/login");
            return null;
        }

        throw error;
    }
}

function downloadJson(data: unknown) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ashes-and-steam-data.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function EditProfilePage() {
    const navigate = useNavigate();
    const [profile, setProfile] = useState<EditableProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [pageMessage, setPageMessage] = useState<PageMessage | null>(null);
    const [action, setAction] = useState<keyof typeof confirmations | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);
    const [modalMessage, setModalMessage] = useState<string | null>(null);
    const [modalCodeGeneration, setModalCodeGeneration] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const confirmation = confirmations[action ?? "export"];

    useEffect(() => {
        let active = true;
        loadEditableProfile((path) => {
            if (active) {
                navigate(path, { replace: true });
            }
        })
            .then((loadedProfile) => {
                if (active) {
                    setProfile(loadedProfile);
                    setLoading(false);
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setLoadError(
                        error instanceof Error ? error.message : "Unable to load your profile.",
                    );
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    function showPageError(error: unknown, fallback: string) {
        if (isSessionAuthenticationError(error)) {
            navigate("/login", { replace: true });
            return;
        }

        setPageMessage({
            variant: "error",
            text: error instanceof Error ? error.message : fallback,
        });
    }

    async function requestCode(inModal = false) {
        if (inModal) {
            setModalError(null);
            setModalMessage(null);
        } else {
            setPageMessage(null);
        }
        setIsSendingCode(true);
        try {
            const result = await api<{ maskedEmail: string }>("/me/2fa", { method: "POST" });
            const message = `Verification code sent to ${result.maskedEmail}.`;
            if (inModal) {
                setModalCodeGeneration((generation) => generation + 1);
                setModalMessage(message);
            } else {
                setPageMessage({ variant: "success", text: message });
            }
        } catch (error) {
            if (inModal && !isSessionAuthenticationError(error)) {
                setModalError(
                    error instanceof Error ? error.message : "Unable to send a verification code.",
                );
            } else {
                showPageError(error, "Unable to send a verification code.");
            }
        } finally {
            setIsSendingCode(false);
        }
    }

    async function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const fields = new FormData(form);
        const currentPassword = String(fields.get("currentPassword") ?? "");
        const newPassword = String(fields.get("newPassword") ?? "");
        setPageMessage(null);
        setIsSaving(true);

        try {
            const updated = await api<EditableProfile>("/me", {
                method: "PATCH",
                body: {
                    username: String(fields.get("username") ?? ""),
                    email: String(fields.get("email") ?? ""),
                    code: String(fields.get("code") ?? ""),
                    ...(currentPassword ? { currentPassword } : {}),
                    ...(newPassword ? { newPassword } : {}),
                },
            });
            setProfile(updated);
            setPageMessage({ variant: "success", text: "Profile updated." });
            form.reset();
        } catch (error) {
            showPageError(error, "Unable to update your profile.");
        } finally {
            setIsSaving(false);
        }
    }

    async function confirmAction(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!action) {
            return;
        }

        setModalError(null);
        setIsConfirming(true);
        try {
            if (action === "export") {
                const data = await api<unknown>("/me/export");
                downloadJson(data);
                setAction(null);
                setPageMessage({ variant: "success", text: "Your data export has started." });
                return;
            }

            const fields = new FormData(event.currentTarget);
            await api<{ deleted: true }>("/me", {
                method: "DELETE",
                body: { code: String(fields.get("code") ?? "") },
            });
            window.location.assign("/");
        } catch (error) {
            if (isSessionAuthenticationError(error)) {
                navigate("/login", { replace: true });
            } else {
                setModalError(
                    error instanceof Error ? error.message : "Unable to complete this request.",
                );
            }
        } finally {
            setIsConfirming(false);
        }
    }

    return (
        <section className="profile-edit">
            <h1>Edit my profile</h1>
            {loading && <Message variant="empty">Loading your profile...</Message>}
            {loadError && <Message variant="error">{loadError}</Message>}
            {pageMessage && <Message variant={pageMessage.variant}>{pageMessage.text}</Message>}
            {profile && (
                <>
                    <form
                        key={`${profile.username}:${profile.email}`}
                        className="profile-form"
                        onSubmit={saveProfile}
                    >
                        <Field
                            label="Username"
                            name="username"
                            autoComplete="username"
                            defaultValue={profile.username}
                            maxLength={255}
                            required
                        />
                        <Field
                            label="E-mail address"
                            name="email"
                            type="email"
                            autoComplete="email"
                            defaultValue={profile.email}
                            required
                        />
                        <fieldset className="profile-password">
                            <legend>Password</legend>
                            <Field
                                label="Current password"
                                name="currentPassword"
                                type="password"
                                autoComplete="current-password"
                            />
                            <Field
                                label="New password"
                                name="newPassword"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                            />
                        </fieldset>
                        <p>A 2FA code is required to confirm.</p>
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => requestCode()}
                            disabled={isSendingCode || isSaving}
                        >
                            {isSendingCode ? "Sending code..." : "Send 2FA code"}
                        </Button>
                        <Field
                            label="2FA code"
                            name="code"
                            autoComplete="one-time-code"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                        />
                        <Button type="submit" disabled={isSaving || isSendingCode}>
                            {isSaving ? "Saving..." : "Save"}
                        </Button>
                    </form>

                    <section className="profile-data">
                        <h2>My data (GDPR)</h2>
                        <p>Download a copy of my data or permanently delete my account.</p>
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setAction("export");
                                setModalError(null);
                                setModalMessage(null);
                            }}
                        >
                            Download
                        </Button>
                        <Button
                            className="button-danger"
                            onClick={() => {
                                setAction("delete");
                                setModalError(null);
                                setModalMessage(null);
                                setModalCodeGeneration(0);
                            }}
                        >
                            Delete my account
                        </Button>
                    </section>
                </>
            )}

            <Modal
                title={confirmation.title}
                open={action !== null}
                onClose={() => {
                    setAction(null);
                    setModalError(null);
                    setModalMessage(null);
                }}
            >
                {action === "delete" && (
                    <>
                        <p>This cannot be undone.</p>
                        <p>
                            Request a fresh code here. Codes expire after five minutes and can only
                            be used once.
                        </p>
                        <Button
                            variant="secondary"
                            onClick={() => requestCode(true)}
                            disabled={isSendingCode || isConfirming}
                        >
                            {isSendingCode ? "Sending code..." : "Send 2FA code"}
                        </Button>
                    </>
                )}
                {action && (
                    <form key={`${action}:${modalCodeGeneration}`} onSubmit={confirmAction}>
                        {action === "delete" && (
                            <Field
                                label="2FA code"
                                name="code"
                                autoComplete="one-time-code"
                                inputMode="numeric"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                required
                            />
                        )}
                        {modalMessage && <Message variant="success">{modalMessage}</Message>}
                        {modalError && <Message variant="error">{modalError}</Message>}
                        <Button type="submit" disabled={isConfirming}>
                            {isConfirming ? "Please wait..." : confirmation.button}
                        </Button>
                    </form>
                )}
            </Modal>

            <p>
                <Link to="/profile">Retour à mon profil</Link>
            </p>
        </section>
    );
}
