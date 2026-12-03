import type { FormEvent, ReactNode } from "react";

// Pages statiques : l'envoi au back sera fait par l'équipe backend.
// Sans preventDefault, le navigateur rechargerait la page avec les champs dans l'adresse.
function handleSubmit(event: FormEvent) {
    event.preventDefault();
}

export default function AuthForm({ title, children }: { title: string; children: ReactNode }) {
    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h2>{title}</h2>
            {children}
        </form>
    );
}
