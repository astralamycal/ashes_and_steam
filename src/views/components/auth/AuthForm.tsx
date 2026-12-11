import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import "../../assets/styles/auth.css";
import type { FieldErrors } from "../../utils/formErrors.ts";
import Message from "../ui/Message.tsx";

export type FormResult = { fields?: FieldErrors; form?: string } | void;

type AuthFormProps = {
    title: string;
    submit: (values: Record<string, string>) => Promise<FormResult>;
    children: ReactNode | ((state: { errors: FieldErrors; pending: boolean }) => ReactNode);
};

// Envoi, erreurs par champ, erreur de formulaire annoncée (role="alert") et focus sur le premier champ en erreur.
export default function AuthForm({ title, submit, children }: AuthFormProps) {
    const form = useRef<HTMLFormElement>(null);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string>();
    const [pending, setPending] = useState(false);

    useEffect(() => {
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }, [errors]);

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const values = Object.fromEntries(
            [...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value)]),
        );
        setPending(true);
        setFormError(undefined);
        const result = await submit(values);
        // Au succès la page est quittée : ne rien mettre à jour sur un composant démonté.
        if (!form.current) return;
        setPending(false);
        setErrors(result?.fields ?? {});
        setFormError(result?.form);
    }

    return (
        <form ref={form} className="auth-form" onSubmit={onSubmit} noValidate>
            <h2>{title}</h2>
            {formError && <Message variant="error">{formError}</Message>}
            {typeof children === "function" ? children({ errors, pending }) : children}
        </form>
    );
}
