import type { LoginInput } from "../../services/auth/LoginService.ts";
import type { UserInput } from "../../services/auth/RegisterService.ts";
import type { AuthenticatedRole } from "../../middlewares/auth.ts";

export interface Account {
    id: number;
    username: string;
    email: string;
    role: AuthenticatedRole;
}

export interface AuthControllerServices {
    register?: {
        saveUserToDb(input: UserInput): Promise<Account>;
        deleteUser?(id: number): Promise<void>;
    };
    login?: {
        validateUser(input: LoginInput, options?: { recordSuccess?: boolean }): Promise<Account>;
        findUserById(id: number): Promise<Account | null>;
        recordSuccessfulLogin(userId: number): Promise<void>;
        recordRejectedTwoFactorCode(userId: number): Promise<void>;
    };
    twoFactor?: {
        sendTwoFactorCode(email: string): Promise<void>;
        verifyTwoFactorCode?(email: string, value: string): Promise<boolean>;
        isVerificationLocked?(email: string): boolean;
    };
}
