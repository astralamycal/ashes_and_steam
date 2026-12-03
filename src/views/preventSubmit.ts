import type { FormEvent } from "react";

// Formulaires statiques : sans preventDefault, le navigateur rechargerait la page
// avec les champs (dont les mots de passe) dans l'adresse.
export function preventSubmit(event: FormEvent) {
    event.preventDefault();
}
