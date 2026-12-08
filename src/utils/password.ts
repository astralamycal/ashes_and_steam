import bcrypt from "bcrypt";

const DEFAULT_SALT_ROUNDS = 12;

function getSaltRounds(): number {
    const configured = Number(process.env.SALT_ROUNDS);
    return Number.isInteger(configured) && configured >= 4 && configured <= 31
        ? configured
        : DEFAULT_SALT_ROUNDS;
}

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, getSaltRounds());
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
    return bcrypt.compare(password, storedHash);
}
