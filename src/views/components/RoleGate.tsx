import { Navigate, Outlet, useOutletContext } from "react-router";
import type { Role } from "./sidebarItems.ts";

// Évite d'afficher un écran inutile : le back revérifie toujours les droits sur chaque route.
export default function RoleGate({ roles }: { roles: Role[] }) {
    const role = useOutletContext<Role>() ?? "Guest";

    if (role === "Guest") return <Navigate to="/login" replace />;
    if (!roles.includes(role)) return <Navigate to="/" replace />;
    return <Outlet context={role} />;
}
