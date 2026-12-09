import { Router } from "express";
import { z } from "zod";
import { LoginService } from "../services/auth/LoginService.ts";
import { RegisterService } from "../services/auth/RegisterService.ts";
import { AdminUserController } from "../controllers/AdminUserController.ts";
import { AdminTransactionController } from "../controllers/AdminTransactionController.ts";
import { AirController } from "../controllers/AirController.ts";
import { AuthController, type AuthControllerServices } from "../controllers/AuthController.ts";
import { CategoryController } from "../controllers/CategoryController.ts";
import { CartController, type CartControllerServices } from "../controllers/CartController.ts";
import { ContactController } from "../controllers/ContactController.ts";
import { CopperValueController } from "../controllers/CopperValueController.ts";
import { DecreeController } from "../controllers/DecreeController.ts";
import { EntryController } from "../controllers/EntryController.ts";
import { EventController } from "../controllers/EventController.ts";
import { LogController } from "../controllers/LogController.ts";
import { MeController } from "../controllers/MeController.ts";
import { MessageController } from "../controllers/MessageController.ts";
import { ProductController } from "../controllers/ProductController.ts";
import { ProductLikeController } from "../controllers/ProductLikeController.ts";
import { PromoCodeController } from "../controllers/PromoCodeController.ts";
import { StripeController } from "../controllers/StripeController.ts";
import { TransactionController } from "../controllers/TransactionController.ts";
import { VoteController } from "../controllers/VoteController.ts";
import { TwoFactorGenerator } from "../services/auth/TwoFactorGenerator.ts";
import { TwoFactorService } from "../services/auth/TwoFactorService.ts";
import { MailService } from "../services/mailer/MailService.ts";
import { requireAuthenticated, requireRole } from "../middlewares/auth.ts";
import { blockUserWritesDuringRedAlert } from "../middlewares/redAlertReadOnly.ts";
import { addCartItemSchema, updateCartItemSchema } from "../shared/schemas/cart.schema.ts";
import {
    createAdminUserSchema,
    updateAdminUserSchema,
} from "../shared/schemas/adminUser.schema.ts";
import { airAlertSchema } from "../shared/schemas/air.schema.ts";
import { createCategorySchema, updateCategorySchema } from "../shared/schemas/category.schema.ts";
import { contactSchema } from "../shared/schemas/contact.schema.ts";
import { createCopperValueSchema } from "../shared/schemas/copperValue.schema.ts";
import { createDecreeSchema, updateDecreeStatusSchema } from "../shared/schemas/decree.schema.ts";
import { shiftNoteSchema, updateShiftNoteSchema } from "../shared/schemas/entry.schema.ts";
import { createEventSchema, updateEventSchema } from "../shared/schemas/event.schema.ts";
import { deleteMeSchema, updateMeSchema } from "../shared/schemas/me.schema.ts";
import { createMessageSchema } from "../shared/schemas/message.schema.ts";
import { createProductSchema, updateProductSchema } from "../shared/schemas/product.schema.ts";
import {
    contactRateLimit,
    loginRateLimit,
    registerRateLimit,
    resendRateLimit,
    verifyRateLimit,
} from "../middlewares/rateLimit.ts";

import {
    createPromoCodeSchema,
    updatePromoCodeSchema,
    validatePromoCodeSchema,
} from "../shared/schemas/promoCode.schema.ts";
import { stripeCheckoutSchema } from "../shared/schemas/stripe.schema.ts";
import { checkoutSchema } from "../shared/schemas/transaction.schema.ts";
import { castVoteSchema } from "../shared/schemas/vote.schema.ts";
import { validateBody, type ValidatedBodyHandler } from "../middlewares/validateBody.ts";
import {
    loginSchema,
    registerSchema,
    verifyTwoFactorSchema,
} from "../shared/schemas/auth.schema.ts";
import type { AdminUserServiceContract } from "../services/AdminUserService.ts";
import type { AdminTransactionServiceContract } from "../services/AdminTransactionService.ts";
import type { AirServiceContract } from "../services/AirService.ts";
import type { CategoryServiceContract } from "../services/CategoryService.ts";
import { ContactService, type ContactServiceContract } from "../services/ContactService.ts";
import type { CopperValueServiceContract } from "../services/CopperValueService.ts";
import type { DecreeServiceContract } from "../services/DecreeService.ts";
import type { EntryServiceContract } from "../services/EntryService.ts";
import type { EventServiceContract } from "../services/EventService.ts";
import type { ProductServiceContract } from "../services/ProductService.ts";
import type { ProductLikeServiceContract } from "../services/ProductLikeService.ts";
import type { PromoCodeServiceContract } from "../services/PromoCodeService.ts";
import type { StripeServiceContract } from "../services/StripeService.ts";
import type { LogServiceContract } from "../services/LogService.ts";
import type { MeServiceContract } from "../services/MeService.ts";
import type { MessageServiceContract } from "../services/MessageService.ts";
import type { TransactionServiceContract } from "../services/TransactionService.ts";
import type { VoteServiceContract } from "../services/VoteService.ts";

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

const mailTestBody = z
    .object({
        to: z.string().trim().email(),
    })
    .strict();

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
        const userWriteDuringAlert = blockUserWritesDuringRedAlert(() =>
            air.isRedAlertActive(),
        );

        router.get("/health", (_req, res) => {
            res.status(200).json({ data: { status: "ok" } });
        });

        router.post(
            "/auth/register",
            registerRateLimit,
            validateBody(registerSchema),
            auth.register,
        );
        router.post("/auth/login", loginRateLimit, validateBody(loginSchema), auth.login);
        router.post(
            "/auth/verify",
            verifyRateLimit,
            validateBody(verifyTwoFactorSchema),
            auth.verify,
        );
        router.post("/auth/resend", resendRateLimit, auth.resend);
        router.post("/auth/logout", auth.logout);
        router.get("/auth/me", requireAuthenticated, auth.currentUser);
        router.get("/me", requireAuthenticated, me.get);
        router.post("/me/2fa", requireAuthenticated, userWriteDuringAlert, me.sendCode);
        router.patch(
            "/me",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(updateMeSchema),
            me.update,
        );
        router.get("/me/export", requireAuthenticated, me.exportData);
        router.delete(
            "/me",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(deleteMeSchema),
            me.remove,
        );

        if (process.env.NODE_ENV !== "production") {
            const testMailer: ValidatedBodyHandler<z.infer<typeof mailTestBody>> = async (
                req,
                res,
            ) => {
                const { to } = req.body;
                await mailer.testConnection();
                const twoFactor =
                    services.twoFactor ??
                    new TwoFactorService(undefined, new TwoFactorGenerator(mailer));
                await twoFactor.sendTwoFactorCode(to);
                res.status(200).json({ data: { message: "2FA code sent" } });
            };
            router.post("/test/mailer", validateBody(mailTestBody), testMailer);
        }

        router.get("/cart", requireAuthenticated, cart.get);
        router.post(
            "/cart/items",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(addCartItemSchema),
            cart.addItem,
        );
        router.patch(
            "/cart/items/:productId",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(updateCartItemSchema),
            cart.updateItem,
        );
        router.delete(
            "/cart/items/:productId",
            requireAuthenticated,
            userWriteDuringAlert,
            cart.removeItem,
        );

        router.get("/products", products.list);
        router.get("/products/liked", requireAuthenticated, products.listLiked);
        router.get("/products/:productId/prices", products.priceHistory);
        router.get("/products/:productId", products.get);
        router.post(
            "/products",
            requireRole("Editor", "Admin"),
            validateBody(createProductSchema),
            products.create,
        );
        router.patch(
            "/products/:productId",
            requireRole("Editor", "Admin"),
            validateBody(updateProductSchema),
            products.update,
        );
        router.delete("/products/:productId", requireRole("Editor", "Admin"), products.delete);
        router.post(
            "/products/:productId/likes",
            requireAuthenticated,
            userWriteDuringAlert,
            productLikes.like,
        );
        router.delete(
            "/products/:productId/likes",
            requireAuthenticated,
            userWriteDuringAlert,
            productLikes.unlike,
        );

        router.get("/categories", categories.list);
        router.post(
            "/admin/categories",
            requireRole("Admin"),
            validateBody(createCategorySchema),
            categories.create,
        );
        router.patch(
            "/admin/categories/:categoryId",
            requireRole("Admin"),
            validateBody(updateCategorySchema),
            categories.update,
        );
        router.delete("/admin/categories/:categoryId", requireRole("Admin"), categories.delete);

        router.get("/events", events.list);
        router.post(
            "/admin/events",
            requireRole("Admin"),
            validateBody(createEventSchema),
            events.create,
        );
        router.patch(
            "/admin/events/:eventId",
            requireRole("Admin"),
            validateBody(updateEventSchema),
            events.update,
        );
        router.delete("/admin/events/:eventId", requireRole("Admin"), events.delete);
        router.get("/entries", requireAuthenticated, entries.list);
        router.post(
            "/entries",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(shiftNoteSchema),
            entries.create,
        );
        router.patch(
            "/entries/:entryId",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(updateShiftNoteSchema),
            entries.update,
        );
        router.delete(
            "/entries/:entryId",
            requireAuthenticated,
            userWriteDuringAlert,
            entries.delete,
        );

        router.get("/admin/promo-codes", requireRole("Admin"), promoCodes.list);
        router.post(
            "/admin/promo-codes",
            requireRole("Admin"),
            validateBody(createPromoCodeSchema),
            promoCodes.create,
        );
        router.patch(
            "/admin/promo-codes/:promoCodeId",
            requireRole("Admin"),
            validateBody(updatePromoCodeSchema),
            promoCodes.update,
        );
        router.post(
            "/promo-codes/validate",
            requireAuthenticated,
            validateBody(validatePromoCodeSchema),
            promoCodes.validate,
        );

        router.get("/admin/users", requireRole("Admin"), adminUsers.list);
        router.get("/admin/users/:userId", requireRole("Admin"), adminUsers.get);
        router.post(
            "/admin/users",
            requireRole("Admin"),
            validateBody(createAdminUserSchema),
            adminUsers.create,
        );
        router.patch(
            "/admin/users/:userId",
            requireRole("Admin"),
            validateBody(updateAdminUserSchema),
            adminUsers.update,
        );
        router.delete("/admin/users/:userId", requireRole("Admin"), adminUsers.delete);

        router.get("/admin/transactions", requireRole("Admin"), adminTransactions.list);
        router.get(
            "/admin/transactions/:transactionId",
            requireRole("Admin"),
            adminTransactions.get,
        );
        router.get("/transactions", requireAuthenticated, transactions.list);
        router.get("/transactions/:transactionId", requireAuthenticated, transactions.get);
        router.post(
            "/transactions",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(checkoutSchema),
            transactions.checkout,
        );
        router.post(
            "/stripe/checkout",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(stripeCheckoutSchema),
            stripe.createCheckout,
        );
        router.post(
            "/checkout/stripe",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(stripeCheckoutSchema),
            stripe.createCheckout,
        );
        router.post("/stripe/webhook", stripe.webhook);

        router.get("/decrees", decrees.list);
        router.get("/decrees/:decreeId", decrees.get);
        router.get("/decrees/:decreeId/votes", votes.list);
        router.post(
            "/decrees/:decreeId/votes",
            requireAuthenticated,
            userWriteDuringAlert,
            validateBody(castVoteSchema),
            votes.create,
        );
        router.post(
            "/decrees",
            requireRole("Admin"),
            validateBody(createDecreeSchema),
            decrees.create,
        );
        router.patch(
            "/decrees/:decreeId",
            requireRole("Admin"),
            validateBody(updateDecreeStatusSchema),
            decrees.updateStatus,
        );

        router.get("/messages", requireRole("Editor", "Admin"), messages.get);
        router.post(
            "/messages",
            requireRole("Editor", "Admin"),
            validateBody(createMessageSchema),
            messages.create,
        );
        router.get("/logs", logs.get);
        router.get("/air", air.get);
        router.post("/air/alert", requireRole("Admin"), validateBody(airAlertSchema), air.setAlert);
        router.post("/contact", contactRateLimit, validateBody(contactSchema), contact.send);
        router.get("/copper-values", copperValues.list);
        router.get("/copper-values/latest", copperValues.latest);
        router.post(
            "/copper-values",
            requireRole("Editor", "Admin"),
            validateBody(createCopperValueSchema),
            copperValues.create,
        );

        this.router = router;
    }
}

export function createApiRouter(services: ApiServices = {}): ReturnType<typeof Router> {
    return new API(services).router;
}

export const apiRouter = new API().router;
