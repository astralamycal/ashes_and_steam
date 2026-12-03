import { Link } from "react-router";
import { sidebarSections } from "./sidebarItems";

export default function Sidebar() {
    return (
        <aside>
            <header>
                <Link to="/">A&amp;S</Link>
            </header>
            <nav aria-label="Navigation principale">
                {sidebarSections.map((section) => (
                    <section key={section.title}>
                        <h2>{section.title}</h2>
                        <ul>
                            {section.items.map((item) => (
                                <li key={`${item.to}-${item.label}`}>
                                    <Link to={item.to}>{item.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </nav>
        </aside>
    );
}
