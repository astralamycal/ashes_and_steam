import type { FormEvent, Ref } from "react";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import type { EditableProfile } from "./editProfile.ts";

type ProfileEditFormProps = {
    profile: EditableProfile;
    formRef: Ref<HTMLFormElement>;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onExport: () => void;
    onDelete: () => void;
};

export default function ProfileEditForm({
    profile,
    formRef,
    onSubmit,
    onExport,
    onDelete,
}: ProfileEditFormProps) {
    return (
        <>
            <form
                ref={formRef}
                key={`${profile.username}:${profile.email}`}
                className="profile-form"
                onSubmit={onSubmit}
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
                    <p className="profile-form-note">Un code 2FA est demandé pour valider.</p>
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
                <Button variant="secondary" onClick={onExport}>
                    Télécharger
                </Button>
                <Button variant="secondary" className="profile-button-gold" onClick={onDelete}>
                    Supprimer le compte
                </Button>
            </section>
        </>
    );
}
