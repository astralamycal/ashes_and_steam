import type { ReactNode } from "react";
import { preventSubmit } from "../preventSubmit.ts";

// Pages statiques : l'envoi au back sera fait par l'équipe backend.
export default function AuthForm({ title, children }: { title: string; children: ReactNode }) {
    return (
        <form className="auth-form" onSubmit={preventSubmit}>
            <h2>{title}</h2>
            {children}
        </form>
    );
}
