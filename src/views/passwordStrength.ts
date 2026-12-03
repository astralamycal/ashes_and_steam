// Simple indication à l'écran : la règle qui fait foi reste celle de l'API (8 caractères).
export function passwordStrength(password: string): { score: number; label: string } {
    if (password.length < 8) {
        return { score: 0, label: "too short" };
    }

    const score =
        1 +
        Number(password.length >= 12) +
        Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
        Number(/[^a-zA-Z]/.test(password));

    return { score, label: ["fair", "fair", "good", "strong"][score - 1] };
}
