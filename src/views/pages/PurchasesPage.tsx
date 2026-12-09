import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiClientError, api } from "../api.ts";
import { loadCurrentUser } from "../auth.ts";
import Card from "../components/Card.tsx";
import Message from "../components/Message.tsx";
import { fromCents, orderNumber, toCents } from "../money.ts";
import type { Purchase } from "../shopTypes.ts";

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

const formatPurchaseTotal = (amount: string) => `${fromCents(toCents(amount))} Cu`;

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
    if (purchases.length === 0) {
        return <Message variant="empty">Aucun achat pour le moment.</Message>;
    }

    return (
        <ul className="purchase-list">
            {purchases.map((order) => {
                const count = order.products.reduce((total, line) => total + line.quantity, 0);
                const number = orderNumber(order.id);

                return (
                    <li key={order.id}>
                        <Card
                            title={`Commande n° ${number}`}
                            actions={
                                <Link
                                    to={`/orders/${order.id}/invoice`}
                                    aria-label={`Facture, commande ${number}`}
                                >
                                    Facture
                                </Link>
                            }
                        >
                            <p>
                                {count} {count === 1 ? "article" : "articles"} ·{" "}
                                <time dateTime={order.date}>{formatDate(order.date)}</time>
                            </p>
                            <p className="purchase-total">
                                {formatPurchaseTotal(order.totalPrice)}
                            </p>
                        </Card>
                    </li>
                );
            })}
        </ul>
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
                            : "Unable to load purchases.",
                    );
                }
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    return (
        <section className="purchases">
            <h1>My purchases</h1>
            {error && <Message variant="error">{error}</Message>}
            {!error && purchases === null && (
                <Message variant="empty">Loading purchases...</Message>
            )}
            {purchases !== null && <PurchaseList purchases={purchases} />}
            <p>
                <Link to="/profile">Retour à mon profil</Link>
            </p>
        </section>
    );
}
