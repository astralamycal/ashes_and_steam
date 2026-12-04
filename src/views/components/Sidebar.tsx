import { Link, NavLink } from "react-router";
import { itemsForRole, sections, type Role } from "./sidebarItems.ts";

export default function Sidebar({ role }: { role: Role }) {
    const items = itemsForRole(role);

    return (
        <aside style={{ width: "240px", minHeight: "100vh", flexShrink: 0 }}>
            <nav className="sidebar" aria-label="Main navigation">
                <Link className="sidebar-logo" to="/" aria-label="A&S, Ashes & Steam home">
                    A&amp;S
                </Link>
                {sections.map((section) => {
                    const links = items.filter((item) => item.section === section);
                    if (links.length === 0) return null;

                    return (
                        <div className="sidebar-section" key={section}>
                            <h2 className="sidebar-heading">{section}</h2>
                            <ul className="sidebar-list">
                                {links.map((item) => (
                                    <li className="sidebar-item" key={item.to}>
                                        <NavLink className="sidebar-link" to={item.to} end>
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
