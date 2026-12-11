import type { PrismaClient } from "../../../generated/prisma/client.ts";
import { Roles } from "../../../generated/prisma/enums.ts";
import { hashPassword } from "../../../src/utils/password.ts";

// Trois comptes de démonstration, un par rôle (habitant, éditeur, admin), dans cet ordre.
export async function seedAccounts(prisma: PrismaClient, seedPassword: string) {
    const accounts = [
        { username: "seed_user", email: "user@seed.ashes-and-steam.local", role: Roles.User },
        { username: "seed_editor", email: "editor@seed.ashes-and-steam.local", role: Roles.Editor },
        { username: "seed_admin", email: "admin@seed.ashes-and-steam.local", role: Roles.Admin },
    ];

    const seededUsers = [];
    for (const account of accounts) {
        const password = await hashPassword(seedPassword);
        const user = await prisma.user.upsert({
            where: { email: account.email },
            update: { username: account.username, role: account.role, password },
            create: { ...account, password },
        });
        seededUsers.push(user);
    }
    return seededUsers;
}
