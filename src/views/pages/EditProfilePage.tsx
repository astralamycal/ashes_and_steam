import { useState } from "react";
import { Link } from "react-router";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Modal from "../components/Modal.tsx";
import { profile } from "../mocks/profile.ts";
import { preventSubmit } from "../preventSubmit.ts";

const confirmations = {
    export: { title: "Download my data", button: "Confirm download" },
    delete: { title: "Delete my account", button: "Delete permanently" },
};

export default function EditProfilePage() {
    const [action, setAction] = useState<keyof typeof confirmations | null>(null);
    const confirmation = confirmations[action ?? "export"];

    return (
        <section className="profile-edit">
            <h1>Edit my profile</h1>
            <form className="profile-form" onSubmit={preventSubmit}>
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
                <Button type="submit">Save</Button>
            </form>

            <section className="profile-data">
                <h2>My data (GDPR)</h2>
                <p>Download a copy of my data or permanently delete my account.</p>
                <Button variant="secondary" onClick={() => setAction("export")}>
                    Download
                </Button>
                <Button className="button-danger" onClick={() => setAction("delete")}>
                    Delete my account
                </Button>
            </section>

            <Modal
                title={confirmation.title}
                open={action !== null}
                onClose={() => setAction(null)}
            >
                {action === "delete" && <p>This cannot be undone.</p>}
                {/* La clé vide le code saisi quand on change d'action. */}
                <form key={action} onSubmit={preventSubmit}>
                    <Field label="2FA code" name="code" autoComplete="one-time-code" required />
                    <Button type="submit">{confirmation.button}</Button>
                </form>
            </Modal>

            <p>
                <Link to="/profile">Back to my profile</Link>
            </p>
        </section>
    );
}
