import { NavLink } from "react-router";
import { itemsForRole, type Role } from "./sidebarItems";

export default function Sidebar({ role }: { role: Role }) {
    return (
        <nav className="sidebar" aria-label="Main navigation">
            <ul className="sidebar-list">
                {itemsForRole(role).map((item) => (
                    <li className="sidebar-item" key={item.to}>
                        <NavLink className="sidebar-link" to={item.to} end>
                            {item.label}
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
