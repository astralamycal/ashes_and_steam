import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../../api/api.ts";
import { loadCurrentUser } from "../../api/auth.ts";
import Message from "../../components/ui/Message.tsx";
import Pagination from "../../components/ui/Pagination.tsx";
import "../../assets/styles/profile.css";
import "../../assets/styles/profile-mobile.css";
import "../../assets/styles/purchases.css";
import { formatCopper, orderNumber } from "../../utils/money.ts";
import type { Purchase } from "../../api/shopTypes.ts";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

// Trois commandes comme sur la maquette, avant de mesurer la place disponible.
const DEFAULT_PAGE_SIZE = 3;

export async function loadPurchases(redirectTo: (path: string) => void) {
    const user = await loadCurrentUser(redirectTo);
    if (!user) {
        return null;
    }

    try {
        const response = await api<{ transactions: Purchase[] }>("/transactions");
        return response.transactions;
    } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
            redirectTo("/login");
            return null;
        }

        throw error;
    }
}

export function PurchaseList({ purchases }: { purchases: Purchase[] }) {
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    // Autant de commandes que la hauteur de la liste en laisse, recalculé quand la fenêtre change.
    const fitRows = useCallback((list: HTMLUListElement | null) => {
        if (!list) return;
        const observer = new ResizeObserver(() => {
            const item = list.firstElementChild as HTMLElement | null;
            if (!item) return;
            const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
            setPageSize(
                Math.max(1, Math.floor((list.clientHeight + gap) / (item.offsetHeight + gap))),
            );
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, []);

    if (purchases.length === 0) {
        return <Message variant="empty">Aucun achat pour le moment.</Message>;
    }

    const current = Math.min(page, Math.ceil(purchases.length / pageSize) - 1);
    const shown = purchases.slice(current * pageSize, (current + 1) * pageSize);

    return (
        <>
            <ul className="purchase-list" ref={fitRows}>
                {shown.map((order) => {
                    const count = order.products.reduce((total, line) => total + line.quantity, 0);
                    const number = orderNumber(order.id);
                    const total = formatCopper(order.totalPrice);

                    return (
                        <li key={order.id} className="profile-block purchase">
                            <span className="purchase-thumb" aria-hidden="true" />
                            <h2>Commande n°{number}</h2>
                            <p className="purchase-meta">
                                {count} {count === 1 ? "article" : "articles"}
                                <span className="purchase-date">
                                    {" "}
                                    · <time dateTime={order.date}>{formatDate(order.date)}</time>
                                </span>
                                {/* Sur mobile, le total passe sur cette ligne à la place de la date. */}
                                <span className="purchase-meta-total" aria-hidden="true">
                                    {" "}
                                    · {total}
                                </span>
                            </p>
                            <p className="purchase-total">{total}</p>
                            <Link
                                className="profile-button purchase-invoice"
                                to={`/orders/${order.id}/invoice`}
                                aria-label={`Facture, commande ${number}`}
                            >
                                Facture
                            </Link>
                        </li>
                    );
                })}
            </ul>
            {purchases.length > pageSize && (
                <Pagination
                    noun="Commandes"
                    total={purchases.length}
                    limit={pageSize}
                    offset={current * pageSize}
                    onChange={(offset) => setPage(offset / pageSize)}
                />
            )}
            <p className="purchase-note">La facture s’ouvre au format imprimable.</p>
        </>
    );
}

export default function PurchasesPage() {
    const navigate = useNavigate();
    const [purchases, setPurchases] = useState<Purchase[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        loadPurchases((path) => {
            if (active) {
                navigate(path, { replace: true });
            }
        })
            .then((loadedPurchases) => {
                if (active && loadedPurchases !== null) {
                    setPurchases(loadedPurchases);
                }
            })
            .catch((loadError: unknown) => {
                if (active) {
                    setError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Impossible de charger vos achats.",
                    );
                }
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    return (
        <section className="profile-page purchases">
            <h1>Mes achats</h1>
            {error && <Message variant="error">{error}</Message>}
            {!error && purchases === null && (
                <Message variant="empty">Chargement des achats…</Message>
            )}
            {purchases !== null && <PurchaseList purchases={purchases} />}
        </section>
    );
}
