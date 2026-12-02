import { hashPassword } from "../utils/SecurityConfig.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";

type UserClient = {
    user: {
        create(args: { data: any }): Promise<any>;
        findUnique(args: { where: any }): Promise<any>;
        update(args: { where: any; data: any }): Promise<any>;
        delete(args: { where: any }): Promise<any>;
    };
};

export class UserService {
    constructor(private readonly client: UserClient = getPrismaClient()) {}

    async createUser(data: any) {
        const hashedPassword = await hashPassword(data.password);
        return this.client.user.create({
            data: { ...data, password: hashedPassword },
        });
    }

    findUserById(id: number) {
        return this.client.user.findUnique({ where: { id } });
    }

    findUserByUsername(username: string) {
        return this.client.user.findUnique({ where: { username } });
    }

    findUserByEmail(email: string) {
        return this.client.user.findUnique({ where: { email } });
    }

    updateUser(id: number, data: any) {
        return this.client.user.update({ where: { id }, data });
    }

    deleteUser(id: number) {
        return this.client.user.delete({ where: { id } });
    }
}
