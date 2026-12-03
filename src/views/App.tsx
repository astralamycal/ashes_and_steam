import { BrowserRouter, Route, Routes } from "react-router";
import Layout from "./components/Layout";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AirQualityPage from "./pages/AirQualityPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import EditorPage from "./pages/EditorPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import RotationCalendarPage from "./pages/RotationCalendarPage";
import ShadowTelegraphPage from "./pages/ShadowTelegraphPage";
import StorefrontPage from "./pages/StorefrontPage";
import SurvivorsPage from "./pages/SurvivorsPage";
import VotesPage from "./pages/VotesPage";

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
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="votes" element={<VotesPage />} />
                    <Route path="air-quality" element={<AirQualityPage />} />
                    <Route path="editor" element={<EditorPage />} />
                    <Route path="admin" element={<AdminDashboardPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
