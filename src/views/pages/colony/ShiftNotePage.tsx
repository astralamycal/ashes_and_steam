import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router";
import { adminErrorMessage } from "../../api/adminApi.ts";
import { api, ApiClientError } from "../../api/api.ts";
import { dayKey, parseDay, shifts, type Shift, type ShiftNote } from "../../utils/calendar.ts";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { useApi } from "../../hooks/useApi.ts";
import ErrorPage from "../ErrorPage.tsx";
import "../../assets/styles/calendar.css";

// Le serveur répond en anglais : on affiche un message français selon le code d'erreur.
export function noteErrorMessage(error: unknown) {
    if (error instanceof ApiClientError) {
        if (error.code === "SHIFT_ALREADY_REGISTERED") {
            return "Vous avez déjà une note pour ce quart ce jour-là.";
        }
        if (error.code === "ENTRY_NOT_FOUND") return "Cette note n'existe plus.";
    }
    return adminErrorMessage(error, "Impossible d'enregistrer la note.");
}

type NoteValues = { shift: Shift; date: string; notes: string };

type FormProps = {
    initial: NoteValues;
    error?: string;
    pending?: boolean;
    onSubmit: (values: NoteValues) => void;
};

export function ShiftNoteForm({ initial, error, pending, onSubmit }: FormProps) {
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSubmit({
            shift: data.get("shift") as Shift,
            date: String(data.get("date")),
            notes: String(data.get("notes")),
        });
    }

    return (
        <form className="shift-note-form" onSubmit={submit}>
            <fieldset disabled={pending}>
                <legend>Quel quart ?</legend>
                {(Object.keys(shifts) as Shift[]).map((shift) => (
                    <label key={shift}>
                        <input
                            type="radio"
                            name="shift"
                            value={shift}
                            defaultChecked={shift === initial.shift}
                            required
                        />{" "}
                        {shift === "MATIN" ? "Matin" : "Soir"}
                    </label>
                ))}
                <Field label="Date" name="date" type="date" defaultValue={initial.date} required />
                <Field
                    label="Note"
                    name="notes"
                    multiline
                    defaultValue={initial.notes}
                    placeholder="Ce qui s'est passé pendant le quart…"
                    required
                    maxLength={2000}
                />
                <Button type="submit">Enregistrer la note</Button>
            </fieldset>
            {error && <Message variant="error">{error}</Message>}
            <p className="shift-note-hint">Une note par quart et par jour, liée à votre compte.</p>
        </form>
    );
}

export default function ShiftNotePage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const { entryId } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [error, setError] = useState<string>();
    const [pending, setPending] = useState(false);
    const entries = useApi<ShiftNote[]>(connected && entryId ? "/entries" : null);

    if (!connected) {
        return (
            <p className="shift-note-login">
                <Link to="/login">Se connecter pour écrire une note de quart</Link>
            </p>
        );
    }

    async function save(values: NoteValues) {
        setError(undefined);
        setPending(true);
        try {
            await api(entryId ? `/entries/${entryId}` : "/entries", {
                method: entryId ? "PATCH" : "POST",
                body: values,
            });
            navigate(`/rotation-calendar?day=${values.date}`);
        } catch (caught) {
            setError(noteErrorMessage(caught));
            setPending(false);
        }
    }

    const heading = <h1>{entryId ? "Modifier la note de quart" : "Note de quart"}</h1>;

    if (!entryId) {
        const shift = params.get("shift") === "SOIR" ? "SOIR" : "MATIN";
        const date = dayKey(parseDay(params.get("date"), new Date()));
        return (
            <section className="shift-note">
                {heading}
                <ShiftNoteForm
                    initial={{ shift, date, notes: "" }}
                    error={error}
                    pending={pending}
                    onSubmit={save}
                />
            </section>
        );
    }

    return (
        <section className="shift-note">
            {heading}
            <Loaded state={entries}>
                {(list) => {
                    const note = list.find((item) => item.id === Number(entryId));
                    if (!note) return <ErrorPage />;
                    return (
                        <ShiftNoteForm
                            initial={{
                                shift: note.shift,
                                date: note.date.slice(0, 10),
                                notes: note.notes,
                            }}
                            error={error}
                            pending={pending}
                            onSubmit={save}
                        />
                    );
                }}
            </Loaded>
        </section>
    );
}
