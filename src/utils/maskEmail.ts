// Affiche l'adresse sans la révéler : première lettre et domaine seulement.
export function maskEmail(email: string): string {
    const [localPart, domain] = email.split("@");
    if (!localPart || !domain) {
        return "***";
    }
    return `${localPart.charAt(0)}···@${domain}`;
}
