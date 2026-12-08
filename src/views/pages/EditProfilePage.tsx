import { useState } from "react";
import { Link } from "react-router";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Modal from "../components/Modal.tsx";
import { profile } from "../mocks/profile.ts";
import { preventSubmit } from "../preventSubmit.ts";

const confirmations = {
    export: { title: "Télécharger mes données", button: "Confirmer le téléchargement" },
    delete: { title: "Supprimer mon compte", button: "Supprimer définitivement" },
};

export default function EditProfilePage() {
    const [action, setAction] = useState<keyof typeof confirmations | null>(null);
    const confirmation = confirmations[action ?? "export"];

    return (
        <section className="profile-edit">
            <h1>Modifier mon profil</h1>
            <form className="profile-form" onSubmit={preventSubmit}>
                <Field
                    label="Nom d'utilisateur"
                    name="username"
                    autoComplete="username"
                    defaultValue={profile.username}
                    maxLength={255}
                    required
                />
                <Field
                    label="Adresse e-mail"
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={profile.email}
                    required
                />
                <fieldset className="profile-password">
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
                <p>Un code de double authentification est requis pour confirmer.</p>
                <Button type="submit">Enregistrer</Button>
            </form>

            <section className="profile-data">
                <h2>Mes données (RGPD)</h2>
                <p>
                    Téléchargez une copie de vos données ou supprimez définitivement votre compte.
                </p>
                <Button variant="secondary" onClick={() => setAction("export")}>
                    Télécharger
                </Button>
                <Button className="button-danger" onClick={() => setAction("delete")}>
                    Supprimer mon compte
                </Button>
            </section>

            <Modal
                title={confirmation.title}
                open={action !== null}
                onClose={() => setAction(null)}
            >
                {action === "delete" && <p>Cette action est irréversible.</p>}
                {/* La clé vide le code saisi quand on change d'action. */}
                <form key={action} onSubmit={preventSubmit}>
                    <Field
                        label="Code de double authentification"
                        name="code"
                        autoComplete="one-time-code"
                        required
                    />
                    <Button type="submit">{confirmation.button}</Button>
                </form>
            </Modal>

            <p>
                <Link to="/profile">Retour à mon profil</Link>
            </p>
        </section>
    );
}
