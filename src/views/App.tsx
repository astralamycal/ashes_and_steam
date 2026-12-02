import { useState } from "react";
import Navigation from "./components/Navigation";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import RotationCalendarPage from "./pages/RotationCalendarPage";
import ShadowTelegraphPage from "./pages/ShadowTelegraphPage";
import StorefrontPage from "./pages/StorefrontPage";
import SurvivorsPage from "./pages/SurvivorsPage";

const pages = {
    storefront: StorefrontPage,
    survivors: SurvivorsPage,
    rotationCalendar: RotationCalendarPage,
    shadowTelegraph: ShadowTelegraphPage,
    contact: ContactPage,
    cart: CartPage,
    adminDashboard: AdminDashboardPage,
};

type PageId = keyof typeof pages;

const navigationItems: { id: PageId; label: string }[] = [
    { id: "storefront", label: "Storefront" },
    { id: "cart", label: "Cart" },
    { id: "rotationCalendar", label: "Rotation calendar" },
    { id: "adminDashboard", label: "Admin" },
    { id: "shadowTelegraph", label: "Shadow telegraph" },
    { id: "contact", label: "Contact" },
    { id: "survivors", label: "Survivors journal" },
];

export default function App() {
    const [page, setPage] = useState<PageId>("storefront");
    const Page = pages[page];

    return (
        <>
            <Navigation current={page} items={navigationItems} onNavigate={setPage} />
            <Page />
        </>
    );
}
