import { hashPassword } from "../../utils/SecurityConfig";
import defaultPrisma from "../../utils/PrismaClient";
import { Prisma } from "../../../generated/prisma/client";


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
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                const target = error.meta?.target;
                const fields = Array.isArray(target) ? target : [String(target)];

                if (fields.some((f) => f.includes("email"))) {
                throw new Error("EMAIL_TAKEN");
                }
                if (fields.some((f) => f.includes("username"))) {
                throw new Error("USERNAME_TAKEN");
                }
                throw new Error("USER_ALREADY_EXISTS");
            }
            throw error;
        }
    }
}
