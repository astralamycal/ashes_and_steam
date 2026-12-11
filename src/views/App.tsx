import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "./components/layout/Layout";
import RoleGate from "./components/layout/RoleGate";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AirQualityPage from "./pages/colony/AirQualityPage";
import CartPage from "./pages/shop/CartPage";
import CheckoutPage from "./pages/shop/CheckoutPage";
import ContactPage from "./pages/ContactPage";
import EditProfilePage from "./pages/account/EditProfilePage";
import EditorPage from "./pages/editor/EditorPage";
import ErrorPage, { RouteErrorPage } from "./pages/ErrorPage";
import InvoicePage from "./pages/shop/InvoicePage";
import LegalPage from "./pages/LegalPage";
import AdminEventsPage from "./pages/admin/AdminEventsPage";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import AdminPromoCodesPage from "./pages/admin/AdminPromoCodesPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminVotesPage from "./pages/admin/AdminVotesPage";
import LoginPage from "./pages/auth/LoginPage";
import OrderConfirmedPage from "./pages/shop/OrderConfirmedPage";
import ProductPage from "./pages/shop/ProductPage";
import ProfilePage from "./pages/account/ProfilePage";
import PurchasesPage from "./pages/account/PurchasesPage";
import RegisterPage from "./pages/auth/RegisterPage";
import RotationCalendarPage from "./pages/colony/RotationCalendarPage";
import ShadowTelegraphPage from "./pages/colony/ShadowTelegraphPage";
import ShiftNotePage from "./pages/colony/ShiftNotePage";
import StorefrontPage from "./pages/shop/StorefrontPage";
import SurvivorsPage from "./pages/colony/SurvivorsPage";
import TwoFactorPage from "./pages/auth/TwoFactorPage";
import VotePage from "./pages/colony/VotePage";
import VotesPage from "./pages/colony/VotesPage";

const router = createBrowserRouter([
    {
        element: <Layout />,
        errorElement: <RouteErrorPage />,
        children: [
            {
                // Une page qui plante est remplacée sans faire disparaître le menu.
                errorElement: <RouteErrorPage />,
                children: [
                    {
                        index: true,
                        handle: { title: "Le Comptoir", search: true },
                        element: <StorefrontPage />,
                    },
                    { path: "login", handle: { title: "Connexion" }, element: <LoginPage /> },
                    {
                        path: "register",
                        handle: { title: "Inscription" },
                        element: <RegisterPage />,
                    },
                    { index: true, handle: { title: "Le Comptoir" }, element: <StorefrontPage /> },
                    {
                        path: "products/:id",
                        handle: { title: "Article" },
                        element: <ProductPage />,
                    },
                    {
                        path: "verify",
                        handle: { title: "Vérification" },
                        element: <TwoFactorPage />,
                    },
                    { path: "cart", handle: { title: "Mon panier" }, element: <CartPage /> },
                    { path: "checkout", handle: { title: "Paiement" }, element: <CheckoutPage /> },
                    {
                        path: "orders/:id/confirmed",
                        handle: { title: "Commande confirmée" },
                        element: <OrderConfirmedPage />,
                    },
                    {
                        path: "orders/:id/invoice",
                        handle: { title: "Facture" },
                        element: <InvoicePage />,
                    },
                    {
                        path: "rotation-calendar",
                        handle: { title: "Calendrier de rotation" },
                        element: <RotationCalendarPage />,
                    },
                    {
                        path: "rotation-calendar/note",
                        handle: { title: "Note de quart" },
                        element: <ShiftNotePage />,
                    },
                    {
                        path: "rotation-calendar/note/:entryId",
                        handle: { title: "Modifier la note de quart" },
                        element: <ShiftNotePage />,
                    },
                    {
                        path: "shadow-telegraph",
                        element: <RoleGate roles={["Editor", "Admin"]} />,
                        children: [
                            {
                                index: true,
                                handle: { title: "Télégraphe" },
                                element: <ShadowTelegraphPage />,
                            },
                        ],
                    },
                    {
                        path: "survivors",
                        handle: { title: "Journal" },
                        element: <SurvivorsPage />,
                    },
                    { path: "contact", handle: { title: "Nous écrire" }, element: <ContactPage /> },
                    { path: "profile", handle: { title: "Mon profil" }, element: <ProfilePage /> },
                    {
                        path: "profile/edit",
                        handle: { title: "Modifier le profil" },
                        element: <EditProfilePage />,
                    },
                    {
                        path: "profile/purchases",
                        handle: { title: "Mes achats" },
                        element: <PurchasesPage />,
                    },
                    { path: "votes", handle: { title: "Votes" }, element: <VotesPage /> },
                    {
                        path: "votes/:id",
                        handle: { title: "Détail du vote" },
                        element: <VotePage />,
                    },
                    {
                        path: "air-quality",
                        handle: { title: "Qualité de l'air" },
                        element: <AirQualityPage />,
                    },
                    {
                        path: "editor",
                        element: <RoleGate roles={["Editor", "Admin"]} />,
                        children: [
                            { index: true, handle: { title: "Éditeur" }, element: <EditorPage /> },
                        ],
                    },
                    {
                        path: "admin",
                        element: <RoleGate roles={["Admin"]} />,
                        children: [
                            {
                                index: true,
                                handle: { title: "Administration" },
                                element: <AdminDashboardPage />,
                            },
                            {
                                path: "users",
                                handle: { title: "Utilisateurs" },
                                element: <AdminUsersPage />,
                            },
                            {
                                path: "products",
                                handle: { title: "Articles" },
                                element: <AdminProductsPage />,
                            },
                            {
                                path: "orders",
                                handle: { title: "Commandes" },
                                element: <AdminOrdersPage />,
                            },
                            {
                                path: "promo-codes",
                                handle: { title: "Codes de réduction" },
                                element: <AdminPromoCodesPage />,
                            },
                            {
                                path: "votes/new",
                                handle: { title: "Créer un vote" },
                                element: <AdminVotesPage />,
                            },
                            {
                                path: "events",
                                handle: { title: "Événements" },
                                element: <AdminEventsPage />,
                            },
                        ],
                    },
                    {
                        path: "legal",
                        handle: { title: "Mentions légales" },
                        element: <LegalPage />,
                    },
                    { path: "*", handle: { title: "Page introuvable" }, element: <ErrorPage /> },
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router} />;
}
