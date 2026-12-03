import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "./components/Layout";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AirQualityPage from "./pages/AirQualityPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import EditorPage from "./pages/EditorPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import RotationCalendarPage from "./pages/RotationCalendarPage";
import ServerErrorPage from "./pages/ServerErrorPage";
import ShadowTelegraphPage from "./pages/ShadowTelegraphPage";
import StorefrontPage from "./pages/StorefrontPage";
import SurvivorsPage from "./pages/SurvivorsPage";
import VotesPage from "./pages/VotesPage";

const router = createBrowserRouter([
    {
        element: <Layout />,
        errorElement: <ServerErrorPage />,
        children: [
            {
                // Une page qui plante est remplacée sans faire disparaître le menu.
                errorElement: <ServerErrorPage />,
                children: [
                    { index: true, element: <StorefrontPage /> },
                    { path: "cart", element: <CartPage /> },
                    { path: "rotation-calendar", element: <RotationCalendarPage /> },
                    { path: "shadow-telegraph", element: <ShadowTelegraphPage /> },
                    { path: "survivors", element: <SurvivorsPage /> },
                    { path: "contact", element: <ContactPage /> },
                    { path: "profile", element: <ProfilePage /> },
                    { path: "votes", element: <VotesPage /> },
                    { path: "air-quality", element: <AirQualityPage /> },
                    { path: "editor", element: <EditorPage /> },
                    { path: "admin", element: <AdminDashboardPage /> },
                    { path: "*", element: <NotFoundPage /> },
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router} />;
}
