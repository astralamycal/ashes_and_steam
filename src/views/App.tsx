import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "./components/Layout";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AirQualityPage from "./pages/AirQualityPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ContactPage from "./pages/ContactPage";
import EditProfilePage from "./pages/EditProfilePage";
import EditorPage from "./pages/EditorPage";
import ErrorPage from "./pages/ErrorPage";
import InvoicePage from "./pages/InvoicePage";
import LoginPage from "./pages/LoginPage";
import OrderConfirmedPage from "./pages/OrderConfirmedPage";
import ProductPage from "./pages/ProductPage";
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
                    { index: true, handle: { title: "Shop" }, element: <StorefrontPage /> },
                    {
                        path: "products/:id",
                        handle: { title: "Item" },
                        element: <ProductPage />,
                    },
                    { path: "login", handle: { title: "Log in" }, element: <LoginPage /> },
                    { path: "register", handle: { title: "Sign up" }, element: <RegisterPage /> },
                    {
                        path: "verify",
                        handle: { title: "Verification" },
                        element: <TwoFactorPage />,
                    },
                    { path: "cart", handle: { title: "My cart" }, element: <CartPage /> },
                    { path: "checkout", handle: { title: "Payment" }, element: <CheckoutPage /> },
                    {
                        path: "orders/:id/confirmed",
                        handle: { title: "Order confirmed" },
                        element: <OrderConfirmedPage />,
                    },
                    {
                        path: "orders/:id/invoice",
                        handle: { title: "Invoice" },
                        element: <InvoicePage />,
                    },
                    {
                        path: "rotation-calendar",
                        handle: { title: "Rotation calendar" },
                        element: <RotationCalendarPage />,
                    },
                    {
                        path: "shadow-telegraph",
                        handle: { title: "Shadow telegraph" },
                        element: <ShadowTelegraphPage />,
                    },
                    {
                        path: "survivors",
                        handle: { title: "Survivors journal" },
                        element: <SurvivorsPage />,
                    },
                    { path: "contact", handle: { title: "Contact" }, element: <ContactPage /> },
                    { path: "profile", handle: { title: "My profile" }, element: <ProfilePage /> },
                    {
                        path: "profile/edit",
                        handle: { title: "Edit profile" },
                        element: <EditProfilePage />,
                    },
                    {
                        path: "profile/purchases",
                        handle: { title: "My purchases" },
                        element: <PurchasesPage />,
                    },
                    { path: "votes", handle: { title: "Votes" }, element: <VotesPage /> },
                    { path: "votes/:id", handle: { title: "Vote" }, element: <VotePage /> },
                    {
                        path: "air-quality",
                        handle: { title: "Air quality" },
                        element: <AirQualityPage />,
                    },
                    { path: "editor", handle: { title: "Editor panel" }, element: <EditorPage /> },
                    { path: "admin", handle: { title: "Admin" }, element: <AdminDashboardPage /> },
                    { path: "*", element: <ErrorPage /> },
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router} />;
}
