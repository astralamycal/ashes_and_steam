import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "./components/Layout";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AirQualityPage from "./pages/AirQualityPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import EditProfilePage from "./pages/EditProfilePage";
import EditorPage from "./pages/EditorPage";
import ErrorPage from "./pages/ErrorPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import PurchasesPage from "./pages/PurchasesPage";
import RegisterPage from "./pages/RegisterPage";
import RotationCalendarPage from "./pages/RotationCalendarPage";
import ShadowTelegraphPage from "./pages/ShadowTelegraphPage";
import StorefrontPage from "./pages/StorefrontPage";
import SurvivorsPage from "./pages/SurvivorsPage";
import TwoFactorPage from "./pages/TwoFactorPage";
import VotePage from "./pages/VotePage";
import VotesPage from "./pages/VotesPage";

const router = createBrowserRouter([
    {
        element: <Layout />,
        errorElement: <ErrorPage />,
        children: [
            {
                // Une page qui plante est remplacée sans faire disparaître le menu.
                errorElement: <ErrorPage />,
                children: [
                    { index: true, handle: { title: "Comptoir" }, element: <StorefrontPage /> },
                    { path: "login", handle: { title: "Connexion" }, element: <LoginPage /> },
                    {
                        path: "register",
                        handle: { title: "Inscription" },
                        element: <RegisterPage />,
                    },
                    {
                        path: "verify",
                        handle: { title: "Vérification" },
                        element: <TwoFactorPage />,
                    },
                    { path: "cart", handle: { title: "Panier" }, element: <CartPage /> },
                    {
                        path: "rotation-calendar",
                        handle: { title: "Calendrier de rotation" },
                        element: <RotationCalendarPage />,
                    },
                    {
                        path: "shadow-telegraph",
                        handle: { title: "Télégraphe" },
                        element: <ShadowTelegraphPage />,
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
                    { path: "editor", handle: { title: "Éditeur" }, element: <EditorPage /> },
                    {
                        path: "admin",
                        handle: { title: "Administration" },
                        element: <AdminDashboardPage />,
                    },
                    { path: "*", element: <ErrorPage /> },
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router} />;
}
