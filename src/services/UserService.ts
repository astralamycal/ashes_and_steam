import { hashPassword } from "../utils/SecurityConfig.ts";
import { getPrismaClient } from "../utils/PrismaClient.ts";
import { Prisma, PrismaClient, type User } from "../../generated/prisma/client.ts";

export interface CreateUserInput {
    username: string;
    email: string;
    password: string;
    role?: Prisma.UserUncheckedCreateInput["role"];
    wallet?: number | string | Prisma.Decimal | null;
    promo_code_id?: number | null;
}

export type UpdateUserInput = Partial<
    Pick<CreateUserInput, "username" | "email" | "role" | "wallet" | "promo_code_id">
> & { password?: string };

interface UserClient {
    user: {
        create(args: { data: CreateUserInput }): Promise<User>;
        findUnique(args: {
            where: Prisma.UserWhereUniqueInput;
            select: { role: true };
        }): Promise<Pick<User, "role"> | null>;
        findUnique(args: { where: Prisma.UserWhereUniqueInput }): Promise<User | null>;
        findUnique<T extends Prisma.UserSelect>(args: {
            where: Prisma.UserWhereUniqueInput;
            select: T;
        }): Promise<Prisma.UserGetPayload<{ select: T }> | null>;
        update(args: {
            where: Prisma.UserWhereUniqueInput;
            data: Prisma.UserUncheckedUpdateInput;
        }): Promise<User>;
        delete(args: { where: Prisma.UserWhereUniqueInput }): Promise<User>;
    };
}

export class UserService {
    constructor(private readonly client: Pick<PrismaClient, "user"> = getPrismaClient()) {}
    async createUser(data: CreateUserInput): Promise<User> {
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

    async updateUser(id: number, data: UpdateUserInput): Promise<User> {
        const { password, ...userData } = data;
        const updateData: Prisma.UserUncheckedUpdateInput = {
            ...userData,
            ...(password === undefined ? {} : { password: await hashPassword(password) }),
        };
        return this.client.user.update({ where: { id }, data: updateData });
    }

    deleteUser(id: number) {
        return this.client.user.delete({ where: { id } });
    }

    async findUserRole(id: number): Promise<User["role"] | null> {
        const user = await this.client.user.findUnique({
            where: { id },
            select: { role: true },
        });

        return user?.role ?? null;
    }
}
