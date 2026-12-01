import {verifyPassword} from "../../utils/SecurityConfig";
import defaultPrisma from "../../utils/PrismaClient";

export interface LoginInput {
  email: string;
  password: string;
}

export class Login {
    constructor(private readonly db: typeof defaultPrisma = defaultPrisma) {}

    async validateUser(input: LoginInput) {
        const email = input.email.trim().toLowerCase();
        const password = input.password;
        
        if (!email || !password) {
            throw new Error("INVALID_LOGIN_INPUT");
        }
    
        try {
            const user = await this.db.user.findUnique({
                where: { email },
            });
    
            if (!user) {
                throw new Error("USER_NOT_FOUND");
            }
    
            const isPasswordValid = await verifyPassword(password, user.password);
    
            if (!isPasswordValid) {
                throw new Error("INVALID_PASSWORD");
            }
    
            return user;
        } catch (error) {
            console.error("Error validating user:", error);
            throw error;
        }
    }
}