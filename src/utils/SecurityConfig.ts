import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;

// Hash a new password
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
}

// Verify a password against a stored hash
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
    return bcrypt.compare(password, storedHash);
}
