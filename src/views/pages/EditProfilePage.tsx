import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ApiClientError, api } from "../api.ts";
import { loadCurrentUser } from "../auth.ts";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Message from "../components/Message.tsx";
import Modal from "../components/Modal.tsx";
import "../assets/styles/profile.css";
import "../assets/styles/profile-mobile.css";
import "../assets/styles/profile-edit.css";

const confirmations = {
    save: { title: "Enregistrer mes modifications", button: "Confirmer" },
    export: { title: "Télécharger mes données", button: "Confirmer le téléchargement" },
    delete: { title: "Supprimer mon compte", button: "Supprimer définitivement" },
};

type EditableProfile = {
    username: string;
    email: string;
};

type ProfileChanges = {
    username: string;
    currentPassword: string;
    newPassword: string;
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
    const formRef = useRef<HTMLFormElement>(null);
    const [profile, setProfile] = useState<EditableProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [pageMessage, setPageMessage] = useState<PageMessage | null>(null);
    const [action, setAction] = useState<keyof typeof confirmations | null>(null);
    const [changes, setChanges] = useState<ProfileChanges | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);
    const [modalMessage, setModalMessage] = useState<string | null>(null);
    const [modalCodeGeneration, setModalCodeGeneration] = useState(0);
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
                        error instanceof Error
                            ? error.message
                            : "Impossible de charger votre profil.",
                    );
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    function openModal(next: keyof typeof confirmations) {
        setAction(next);
        setModalError(null);
        setModalMessage(null);
        setModalCodeGeneration(0);
    }

    async function requestCode() {
        setModalError(null);
        setModalMessage(null);
        setIsSendingCode(true);
        try {
            const result = await api<{ maskedEmail: string }>("/me/2fa", { method: "POST" });
            setModalCodeGeneration((generation) => generation + 1);
            setModalMessage(`Code de vérification envoyé à ${result.maskedEmail}.`);
        } catch (error) {
            if (isSessionAuthenticationError(error)) {
                navigate("/login", { replace: true });
            } else {
                setModalError(
                    error instanceof Error ? error.message : "Impossible d’envoyer le code.",
                );
            }
        } finally {
            setIsSendingCode(false);
        }
    }

    // Le code 2FA est demandé dans la fenêtre : il est envoyé dès son ouverture.
    function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setPageMessage(null);
        setChanges({
            username: String(fields.get("username") ?? ""),
            currentPassword: String(fields.get("currentPassword") ?? ""),
            newPassword: String(fields.get("newPassword") ?? ""),
        });
        openModal("save");
        void requestCode();
    }

    async function confirmAction(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!action) {
            return;
        }

        const code = String(new FormData(event.currentTarget).get("code") ?? "");
        setModalError(null);
        setIsConfirming(true);
        try {
            if (action === "save" && changes && profile) {
                const updated = await api<EditableProfile>("/me", {
                    method: "PATCH",
                    body: {
                        username: changes.username,
                        // L'e-mail n'est pas modifiable : on renvoie l'actuel.
                        email: profile.email,
                        code,
                        ...(changes.currentPassword
                            ? { currentPassword: changes.currentPassword }
                            : {}),
                        ...(changes.newPassword ? { newPassword: changes.newPassword } : {}),
                    },
                });
                setProfile(updated);
                setAction(null);
                formRef.current?.reset();
                setPageMessage({ variant: "success", text: "Profil mis à jour." });
                return;
            }

            if (action === "export") {
                const data = await api<unknown>("/me/export");
                downloadJson(data);
                setAction(null);
                setPageMessage({
                    variant: "success",
                    text: "Le téléchargement de vos données a commencé.",
                });
                return;
            }

            await api<{ deleted: true }>("/me", { method: "DELETE", body: { code } });
            window.location.assign("/");
        } catch (error) {
            if (isSessionAuthenticationError(error)) {
                navigate("/login", { replace: true });
            } else {
                setModalError(
                    error instanceof Error ? error.message : "Impossible de terminer l’opération.",
                );
            }
        } finally {
            setIsConfirming(false);
        }
    }

    const needsCode = action === "save" || action === "delete";

    return (
        <section className="profile-page profile-edit">
            <h1>Modifier mon profil</h1>
            {loading && <Message variant="empty">Chargement de votre profil…</Message>}
            {loadError && <Message variant="error">{loadError}</Message>}
            {pageMessage && <Message variant={pageMessage.variant}>{pageMessage.text}</Message>}
            {profile && (
                <>
                    <form
                        ref={formRef}
                        key={`${profile.username}:${profile.email}`}
                        className="profile-form"
                        onSubmit={saveProfile}
                    >
                        <div className="profile-form-main">
                            <Field
                                label="Nom d’utilisateur"
                                name="username"
                                autoComplete="username"
                                defaultValue={profile.username}
                                maxLength={255}
                                required
                            />
                            <Field
                                label="E-mail (non modifiable)"
                                name="email"
                                type="email"
                                autoComplete="email"
                                defaultValue={profile.email}
                                disabled
                            />
                            <Button type="submit" className="profile-button-gold">
                                Enregistrer
                            </Button>
                            <p className="profile-form-note">
                                Un code 2FA est demandé pour valider.
                            </p>
                        </div>
                        <fieldset className="profile-block profile-password">
                            <legend>Mot de passe</legend>
                            <Field
                                label="Mot de passe actuel"
                                name="currentPassword"
                                type="password"
                                autoComplete="current-password"
                            />
                            <Field
                                label="Nouveau mot de passe"
                                name="newPassword"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                            />
                        </fieldset>
                    </form>

                    <section className="profile-block profile-data">
                        <h2>Mes données (RGPD)</h2>
                        <p>Télécharger une copie ou supprimer définitivement mon compte.</p>
                        <Button variant="secondary" onClick={() => openModal("export")}>
                            Télécharger
                        </Button>
                        <Button
                            variant="secondary"
                            className="profile-button-gold"
                            onClick={() => openModal("delete")}
                        >
                            Supprimer le compte
                        </Button>
                    </section>
                </>
            )}

            <Modal
                title={confirmation.title}
                open={action !== null}
                onClose={() => setAction(null)}
            >
                {action === "delete" && <p>Cette action est irréversible.</p>}
                {needsCode && (
                    <>
                        <p>Les codes expirent après cinq minutes et ne servent qu’une fois.</p>
                        <Button
                            variant="secondary"
                            onClick={() => requestCode()}
                            disabled={isSendingCode || isConfirming}
                        >
                            {isSendingCode
                                ? "Envoi du code…"
                                : action === "save"
                                  ? "Renvoyer le code 2FA"
                                  : "Envoyer le code 2FA"}
                        </Button>
                    </>
                )}
                {action && (
                    <form key={`${action}:${modalCodeGeneration}`} onSubmit={confirmAction}>
                        {needsCode && (
                            <Field
                                label="Code 2FA"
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
                            {isConfirming ? "Veuillez patienter…" : confirmation.button}
                        </Button>
                    </form>
                )}
            </Modal>
        </section>
    );
}
