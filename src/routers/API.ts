import { Router } from "express";
import { LoginService } from "../services/auth/LoginService.ts";
import { RegisterService } from "../services/auth/RegisterService.ts";
import { AdminUserController } from "../controllers/admin/AdminUserController.ts";
import { AdminTransactionController } from "../controllers/admin/AdminTransactionController.ts";
import { AirController } from "../controllers/colony/AirController.ts";
import { AuthController } from "../controllers/auth/AuthController.ts";
import type { AuthControllerServices } from "../controllers/auth/auth.types.ts";
import { CategoryController } from "../controllers/catalog/CategoryController.ts";
import {
    CartController,
    type CartControllerServices,
} from "../controllers/checkout/CartController.ts";
import { ContactController } from "../controllers/colony/ContactController.ts";
import { CopperValueController } from "../controllers/economy/CopperValueController.ts";
import { DecreeController } from "../controllers/colony/DecreeController.ts";
import { EntryController } from "../controllers/colony/EntryController.ts";
import { EventController } from "../controllers/colony/EventController.ts";
import { LogController } from "../controllers/colony/LogController.ts";
import { MeController } from "../controllers/account/MeController.ts";
import { MessageController } from "../controllers/colony/MessageController.ts";
import { ProductController } from "../controllers/catalog/ProductController.ts";
import { ProductLikeController } from "../controllers/catalog/ProductLikeController.ts";
import { PromoCodeController } from "../controllers/checkout/PromoCodeController.ts";
import { StripeController } from "../controllers/checkout/StripeController.ts";
import { TransactionController } from "../controllers/checkout/TransactionController.ts";
import { VoteController } from "../controllers/colony/VoteController.ts";
import { TwoFactorGenerator } from "../services/auth/TwoFactorGenerator.ts";
import { TwoFactorService } from "../services/auth/TwoFactorService.ts";
import { MailService } from "../services/mailer/MailService.ts";
import { blockUserWritesDuringRedAlert } from "../middlewares/redAlertReadOnly.ts";
import type { AdminUserServiceContract } from "../services/admin/AdminUserService.ts";
import type { AdminTransactionServiceContract } from "../services/admin/AdminTransactionService.ts";
import type { AirServiceContract } from "../services/colony/AirService.ts";
import type { CategoryServiceContract } from "../services/catalog/CategoryService.ts";
import { ContactService, type ContactServiceContract } from "../services/colony/ContactService.ts";
import type { CopperValueServiceContract } from "../services/economy/CopperValueService.ts";
import type { DecreeServiceContract } from "../services/colony/DecreeService.ts";
import type { EntryServiceContract } from "../services/colony/EntryService.ts";
import type { EventServiceContract } from "../services/colony/EventService.ts";
import type { ProductServiceContract } from "../services/catalog/product.types.ts";
import type { ProductLikeServiceContract } from "../services/catalog/ProductLikeService.ts";
import type { PromoCodeServiceContract } from "../services/checkout/PromoCodeService.ts";
import type { StripeServiceContract } from "../services/checkout/stripe.types.ts";
import type { LogServiceContract } from "../services/colony/LogService.ts";
import type { MeServiceContract } from "../services/account/MeService.ts";
import type { MessageServiceContract } from "../services/colony/MessageService.ts";
import type { TransactionServiceContract } from "../services/checkout/TransactionService.ts";
import type { VoteServiceContract } from "../services/colony/VoteService.ts";
import { registerAuthRoutes } from "./routes/auth.routes.ts";
import { registerAccountRoutes } from "./routes/account.routes.ts";
import { registerCatalogRoutes } from "./routes/catalog.routes.ts";
import { registerCheckoutRoutes } from "./routes/checkout.routes.ts";
import { registerAdminRoutes } from "./routes/admin.routes.ts";
import { registerColonyRoutes } from "./routes/colony.routes.ts";
import { registerEconomyRoutes } from "./routes/economy.routes.ts";

export interface ApiServices extends AuthControllerServices, CartControllerServices {
    mailer?: Pick<MailService, "testConnection" | "sendMail">;
    twoFactor?: {
        sendTwoFactorCode(email: string): Promise<void>;
        verifyTwoFactorCode?(email: string, value: string): Promise<boolean>;
        isVerificationLocked?(email: string): boolean;
    };
    messages?: MessageServiceContract;
    logs?: LogServiceContract;
    me?: MeServiceContract;
    products?: ProductServiceContract;
    categories?: CategoryServiceContract;
    contact?: ContactServiceContract;
    events?: EventServiceContract;
    promoCodes?: PromoCodeServiceContract;
    adminUsers?: AdminUserServiceContract;
    adminTransactions?: AdminTransactionServiceContract;
    air?: AirServiceContract;
    decrees?: DecreeServiceContract;
    votes?: VoteServiceContract;
    entries?: EntryServiceContract;
    copperValues?: CopperValueServiceContract;
    productLikes?: ProductLikeServiceContract;
    stripe?: StripeServiceContract;
    transactions?: TransactionServiceContract;
}

export class API {
    readonly router: ReturnType<typeof Router>;

    constructor(services: ApiServices = {}) {
        const router = Router();
        const mailer = services.mailer ?? new MailService();
        let defaultTwoFactorService: TwoFactorService | undefined;
        const getDefaultTwoFactorService = (): TwoFactorService => {
            if (!defaultTwoFactorService) {
                defaultTwoFactorService = new TwoFactorService(
                    undefined,
                    new TwoFactorGenerator(mailer),
                );
            }
            return defaultTwoFactorService;
        };
        const twoFactorService = services.twoFactor ?? {
            sendTwoFactorCode: (email: string) =>
                getDefaultTwoFactorService().sendTwoFactorCode(email),
            verifyTwoFactorCode: (email: string, value: string) =>
                getDefaultTwoFactorService().verifyTwoFactorCode(email, value),
            isVerificationLocked: (email: string) =>
                getDefaultTwoFactorService().isVerificationLocked(email),
        };
        let defaultRegisterService: RegisterService | undefined;
        const registerService = services.register ?? {
            saveUserToDb: (input: Parameters<RegisterService["saveUserToDb"]>[0]) => {
                defaultRegisterService ??= new RegisterService();
                return defaultRegisterService.saveUserToDb(input);
            },
            deleteUser: (id: number) => {
                defaultRegisterService ??= new RegisterService();
                return defaultRegisterService.deleteUser(id);
            },
        };
        let defaultLoginService: LoginService | undefined;
        const loginService = services.login ?? {
            validateUser: (
                input: Parameters<LoginService["validateUser"]>[0],
                options?: Parameters<LoginService["validateUser"]>[1],
            ) => {
                defaultLoginService ??= new LoginService();
                return defaultLoginService.validateUser(input, options);
            },
            findUserById: (id: number) => {
                defaultLoginService ??= new LoginService();
                return defaultLoginService.findUserById(id);
            },
            recordSuccessfulLogin: (userId: number) => {
                defaultLoginService ??= new LoginService();
                return defaultLoginService.recordSuccessfulLogin(userId);
            },
            recordRejectedTwoFactorCode: (userId: number) => {
                defaultLoginService ??= new LoginService();
                return defaultLoginService.recordRejectedTwoFactorCode(userId);
            },
        };
        const auth = new AuthController({
            ...services,
            register: registerService,
            login: loginService,
            twoFactor: twoFactorService,
        });
        const cart = new CartController(services.cart);
        const messages = new MessageController(services.messages);
        const logs = new LogController(services.logs);
        const me = new MeController(services.me);
        const products = new ProductController(services.products);
        const categories = new CategoryController(services.categories);
        const contact = new ContactController(services.contact ?? new ContactService(mailer));
        const events = new EventController(services.events);
        const promoCodes = new PromoCodeController(services.promoCodes);
        const adminUsers = new AdminUserController(services.adminUsers);
        const adminTransactions = new AdminTransactionController(services.adminTransactions);
        const air = new AirController(services.air);
        const decrees = new DecreeController(services.decrees);
        const votes = new VoteController(services.votes);
        const entries = new EntryController(services.entries);
        const copperValues = new CopperValueController(services.copperValues);
        const productLikes = new ProductLikeController(services.productLikes);
        const stripe = new StripeController(services.stripe);
        const transactions = new TransactionController(services.transactions);
        const userWriteDuringAlert = blockUserWritesDuringRedAlert(() => air.isRedAlertActive());

        router.get("/health", (_req, res) => {
            res.status(200).json({ data: { status: "ok" } });
        });

        registerAuthRoutes(router, { auth });
        registerAccountRoutes(router, { me }, userWriteDuringAlert);
        registerCatalogRoutes(router, { products, productLikes, categories }, userWriteDuringAlert);
        registerCheckoutRoutes(
            router,
            { cart, promoCodes, transactions, stripe },
            userWriteDuringAlert,
        );
        registerAdminRoutes(router, { adminUsers, adminTransactions });
        registerColonyRoutes(
            router,
            { events, entries, decrees, votes, messages, logs, air, contact },
            userWriteDuringAlert,
        );
        registerEconomyRoutes(router, { copperValues });

        this.router = router;
    }
}

export function createApiRouter(services: ApiServices = {}): ReturnType<typeof Router> {
    return new API(services).router;
}

export const apiRouter = new API().router;
