import { Link, NavLink } from "react-router";
import "../assets/styles/sideBar.css";
import { itemsForRole, sections, type Role } from "./sidebarItems.ts";

type SidebarProps = {
    role: Role;
    id?: string;
    isOpen?: boolean;
    onClose?: () => void;
};

export default function Sidebar({
    role,
    id = "primary-sidebar",
    isOpen = false,
    onClose,
}: SidebarProps) {
    const items = itemsForRole(role);

    return (
        <aside
            id={id}
            className={`layout-sidebar bar${isOpen ? " is-open" : ""}`}
            data-open={isOpen ? "true" : "false"}
        >
            <nav className="sidebar" aria-label="Navigation principale">
                <div className="sidebar-top">
                    <Link
                        className="sidebar-logo"
                        to="/"
                        aria-label="Ashes & Steam, accueil"
                        onClick={onClose}
                    >
                        A&amp;S
                    </Link>
                    {onClose && (
                        <button
                            type="button"
                            className="sidebar-close"
                            aria-label="Fermer la navigation"
                            onClick={onClose}
                        >
                            ×
                        </button>
                    )}
                </div>
                {sections.map((section) => {
                    const links = items.filter((item) => item.section === section);
                    if (links.length === 0) return null;

                    return (
                        <div className="sidebar-section" key={section}>
                            <h2 className="sidebar-heading">{section}</h2>
                            <ul className="sidebar-list">
                                {links.map((item) => (
                                    <li className="sidebar-item" key={item.to}>
                                        <NavLink
                                            className={({ isActive }) =>
                                                isActive ? "sidebar-link is-active" : "sidebar-link"
                                            }
                                            to={item.to}
                                            end
                                            onClick={onClose}
                                        >
                                            {item.label}
                                        </NavLink>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </nav>
        </aside>
    );
}
