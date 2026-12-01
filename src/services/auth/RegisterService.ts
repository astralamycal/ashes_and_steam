import { PrismaClient } from "@prisma/client/extension";

class Register {
    

    async saveUsertoDB(user: any) {
        try {
            const prisma = new PrismaClient();
            const newUser = await prisma.user.create({
                data: {
                    username: user.username,
                    email: user.email,
                    password: user.password,
                    role: "user",
                },
            });
            return newUser;
        } catch (error) {
            console.error("Error saving user to database:", error);
            throw error;
        }
    }
    

}