import { hashPassword } from "../../utils/SecurityConfig";
import defaultPrisma from "../../utils/PrismaClient";


export interface UserInput {
  username: string;
  email: string;
  password: string;
  promoCodeId?: number;
}

export class Register {
    constructor(private readonly db: typeof defaultPrisma = defaultPrisma) {}

    async saveUsertoDB(user: UserInput) {
        const username = user.username.trim();
        const email = user.email.trim().toLowerCase();
        const password = user.password;
        const promoCodeId = user.promoCodeId;

        if (!username || !email || password.length < 8) {
            throw new Error("INVALID_REGISTRATION_INPUT");
        }

        const hashedPassword = await hashPassword(password);
        
    try {
      return await this.db.user.create({
        data: {
          username,
          email,
          password: hashedPassword,
          role: "User",
          promoCodeId: promoCodeId || null,
        }
      });
    } catch (error) {
            console.error("Error saving user to database:", error);
            throw error;
        }
    }
    
}
