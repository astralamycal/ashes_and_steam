import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import AuthLayout from "./components/AuthLayout";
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
import VotesPage from "./pages/VotesPage";

const router = createBrowserRouter([
    {
        element: <AuthLayout />,
        errorElement: <ErrorPage />,
        children: [
            { path: "login", element: <LoginPage /> },
            { path: "register", element: <RegisterPage /> },
            { path: "verify", element: <TwoFactorPage /> },
        ],
    },
    {
        element: <Layout />,
        errorElement: <ErrorPage />,
        children: [
            {
                // Une page qui plante est remplacée sans faire disparaître le menu.
                errorElement: <ErrorPage />,
                children: [
                    { index: true, element: <StorefrontPage /> },
                    { path: "cart", element: <CartPage /> },
                    { path: "rotation-calendar", element: <RotationCalendarPage /> },
                    { path: "shadow-telegraph", element: <ShadowTelegraphPage /> },
                    { path: "survivors", element: <SurvivorsPage /> },
                    { path: "contact", element: <ContactPage /> },
                    { path: "profile", element: <ProfilePage /> },
                    { path: "profile/edit", element: <EditProfilePage /> },
                    { path: "profile/purchases", element: <PurchasesPage /> },
                    { path: "votes", element: <VotesPage /> },
                    { path: "air-quality", element: <AirQualityPage /> },
                    { path: "editor", element: <EditorPage /> },
                    { path: "admin", element: <AdminDashboardPage /> },
                    { path: "*", element: <ErrorPage /> },
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router} />;
}
