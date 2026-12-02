import { BrowserRouter, Route, Routes } from "react-router";
import Layout from "./components/Layout";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import NotFoundPage from "./pages/NotFoundPage";
import RotationCalendarPage from "./pages/RotationCalendarPage";
import ShadowTelegraphPage from "./pages/ShadowTelegraphPage";
import StorefrontPage from "./pages/StorefrontPage";
import SurvivorsPage from "./pages/SurvivorsPage";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<Layout />}>
                    <Route index element={<StorefrontPage />} />
                    <Route path="cart" element={<CartPage />} />
                    <Route path="rotation-calendar" element={<RotationCalendarPage />} />
                    <Route path="shadow-telegraph" element={<ShadowTelegraphPage />} />
                    <Route path="survivors" element={<SurvivorsPage />} />
                    <Route path="contact" element={<ContactPage />} />
                    <Route path="admin" element={<AdminDashboardPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
