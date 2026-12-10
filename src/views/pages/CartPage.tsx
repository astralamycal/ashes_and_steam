import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useOutletContext } from "react-router";
import type { CartDto, MeProfileDto, ValidatedPromoCodeDto } from "../../shared/dto/index.ts";
import type { UpdateCartItemInput } from "../../shared/schemas/cart.schema.ts";
import type { ValidatePromoCodeInput } from "../../shared/schemas/promoCode.schema.ts";
import { api } from "../api.ts";
import { notifyCartChanged, purchaseErrorMessage } from "../cartApi.ts";
import Button from "../components/Button.tsx";
import Field from "../components/Field.tsx";
import Message from "../components/Message.tsx";
import QuantityInput from "../components/QuantityInput.tsx";
import Loading from "../components/Loading.tsx";
import type { Role } from "../components/sidebarItems.ts";
import { discountOf, formatCopper, fromCents, toCents } from "../money.ts";
import type { Cart, CartLine, Promo } from "../shopTypes.ts";
import { useApi } from "../useApi.ts";
import "../assets/styles/cart.css";
import "../assets/styles/cart-mobile.css";

type LineProps = {
    line: CartLine;
    onQuantity: (line: CartLine, quantity: number) => void;
    onRemove: () => void;
};

function Line({ line, onQuantity, onRemove }: LineProps) {
    const { productId, name, imageUrl, category, unitPrice, quantity, stock, subtotal } = line;
    const [draft, setDraft] = useState(String(quantity));
    // shortcut: GET /api/cart ne renvoie pas le stock, plafond provisoire ; le serveur refuse le surplus.
    const max = stock ?? 99;

    const inRange = (next: number) => Number.isInteger(next) && next >= 1 && next <= max;

    function change(value: string) {
        setDraft(value);
        const next = Number(value);
        // Une saisie invalide reste affichée avec son erreur ; le total garde la dernière valide.
        if (inRange(next) && next !== quantity) {
            onQuantity(line, next);
        }
    }

    return (
        <tr>
            {/* Vignette décorative : le nom suit dans l'en-tête de ligne. */}
            <td className="cart-thumb">
                {imageUrl ? <img src={imageUrl} alt="" /> : <span className="thumb-placeholder" />}
            </td>
            <th scope="row">
                <Link to={`/products/${productId}`}>{name}</Link>
                {category && <p>{category.name}</p>}
            </th>
            <td className="cart-price">{formatCopper(unitPrice)}</td>
            <td className="cart-quantity">
                {/* L'en-tête « Quantité » le montre déjà : le libellé reste pour les lecteurs d'écran. */}
                <QuantityInput
                    hideLabel
                    label={`Quantité de ${name}`}
                    value={draft}
                    max={max}
                    error={inRange(Number(draft)) ? undefined : `Entre 1 et ${max}.`}
                    onChange={change}
                />
            </td>
            <td className="cart-subtotal">{formatCopper(subtotal)}</td>
            <td className="cart-remove">
                <Button variant="secondary" aria-label={`Retirer ${name}`} onClick={onRemove}>
                    Retirer
                </Button>
            </td>
        </tr>
    );
}

type PromoFormProps = {
    promo?: Promo;
    discount: string;
    error?: string;
    onApply: (code: string) => void;
    onClear: () => void;
};

function PromoForm({ promo, discount, error, onApply, onClear }: PromoFormProps) {
    const form = useRef<HTMLFormElement>(null);

    // Le focus sur le champ fait lire son erreur au lecteur d'écran.
    useEffect(() => {
        if (error) form.current?.querySelector("input")?.focus();
    }, [error]);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onApply(String(new FormData(event.currentTarget).get("code")));
    }

    return (
        <>
            <form ref={form} className="promo-form" onSubmit={submit} noValidate>
                <Field label="Code promo" name="code" autoComplete="off" error={error} />
                <Button type="submit" variant="secondary">
                    Appliquer
                </Button>
            </form>
            {/* Toujours présent, pour que le lecteur d'écran annonce le code appliqué. */}
            <p role="status">{promo && `${promo.code} appliqué : −${formatCopper(discount)}.`}</p>
            {promo && (
                <Button variant="secondary" onClick={onClear}>
                    Retirer le code
                </Button>
            )}
        </>
    );
}

type CartViewProps = {
    cart: Cart;
    // Absent tant que l'API ne renvoie pas le solde.
    wallet?: string;
    promo?: Promo;
    promoError?: string;
    status: string;
    editError?: string;
    onQuantity: (line: CartLine, quantity: number) => void;
    onRemove: (line: CartLine) => void;
    onApplyPromo: (code: string) => void;
    onClearPromo: () => void;
};

export function CartView({
    cart,
    wallet,
    promo,
    promoError,
    status,
    editError,
    onQuantity,
    onRemove,
    onApplyPromo,
    onClearPromo,
}: CartViewProps) {
    const title = useRef<HTMLHeadingElement>(null);
    const { items } = cart;
    const discount = discountOf(cart.total, promo);
    const total = fromCents(toCents(cart.total) - toCents(discount));
    const remaining = wallet === undefined ? undefined : toCents(wallet) - toCents(total);

    function remove(line: CartLine) {
        onRemove(line);
        // La ligne disparaît avec son bouton : le focus revient en haut de la page.
        title.current?.focus();
    }

    return (
        <section className="cart">
            <h1 ref={title} tabIndex={-1}>
                Mon panier
            </h1>
            <p role="status">{status}</p>
            {editError && <Message variant="error">{editError}</Message>}
            {items.length === 0 ? (
                <section className="cart-empty">
                    <h2>Votre panier prend la poussière.</h2>
                    <p>Le comptoir regorge pourtant de trésors récupérés.</p>
                    <Link className="button button-secondary" to="/">
                        Aller au comptoir
                    </Link>
                </section>
            ) : (
                <>
                    <p>
                        {items.length} {items.length === 1 ? "article" : "articles"} · les prix sont
                        figés au paiement
                    </p>
                    <table className="cart-table">
                        <thead>
                            <tr>
                                <td />
                                <th scope="col">Article</th>
                                <th scope="col">Prix</th>
                                <th scope="col">Quantité</th>
                                <th scope="col">Sous-total</th>
                                <th scope="col">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((line) => (
                                <Line
                                    key={line.productId}
                                    line={line}
                                    onQuantity={onQuantity}
                                    onRemove={() => remove(line)}
                                />
                            ))}
                        </tbody>
                    </table>
                    <p>
                        <Link to="/">Continuer mes achats</Link>
                    </p>
                    <section className="cart-summary">
                        <h2>Récapitulatif</h2>
                        <dl>
                            <dt>Sous-total</dt>
                            <dd>{formatCopper(cart.total)}</dd>
                        </dl>
                        <PromoForm
                            promo={promo}
                            discount={discount}
                            error={promoError}
                            onApply={onApplyPromo}
                            onClear={onClearPromo}
                        />
                        <dl>
                            <dt>Réduction</dt>
                            <dd className="cart-discount">−{formatCopper(discount)}</dd>
                            <dt>Total</dt>
                            <dd className="cart-total">{formatCopper(total)}</dd>
                        </dl>
                        {wallet !== undefined && remaining !== undefined && (
                            <dl className="cart-balance">
                                <dt>Solde actuel</dt>
                                <dd>{formatCopper(wallet)}</dd>
                                <dt>Solde après achat</dt>
                                <dd>{remaining < 0 ? "—" : formatCopper(fromCents(remaining))}</dd>
                            </dl>
                        )}
                        {remaining !== undefined && remaining < 0 ? (
                            <>
                                <Message variant="error">
                                    Solde insuffisant : il manque{" "}
                                    {formatCopper(fromCents(-remaining))}.
                                </Message>
                                <Button disabled>Passer au paiement</Button>
                            </>
                        ) : (
                            // Le code promo suit jusqu'au paiement, où le serveur le revalide.
                            <Link
                                className="button button-primary"
                                to="/checkout"
                                state={{ promo }}
                            >
                                Passer au paiement
                            </Link>
                        )}
                    </section>
                </>
            )}
        </section>
    );
}

export default function CartPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const loaded = useApi<CartDto>(connected ? "/cart" : null);
    const me = useApi<MeProfileDto>(connected ? "/me" : null);
    // Chaque modification renvoie le panier à jour : il remplace le premier chargement.
    const [updated, setUpdated] = useState<CartDto>();
    const [promo, setPromo] = useState<ValidatedPromoCodeDto>();
    const [promoError, setPromoError] = useState<string>();
    const [status, setStatus] = useState("");
    const [editError, setEditError] = useState<string>();

    if (!connected) return <Navigate to="/login" replace />;

    const cart = updated ?? loaded.data;
    if (loaded.loading) return <Loading label="Chargement du panier…" />;
    if (!cart) {
        return (
            <Message variant="error">
                Impossible de charger le panier.{" "}
                <Button variant="secondary" onClick={loaded.retry}>
                    Réessayer
                </Button>
            </Message>
        );
    }

    function edit(request: Promise<CartDto>, success: string) {
        request
            .then((next) => {
                setUpdated(next);
                notifyCartChanged();
                setStatus(success);
                setEditError(undefined);
            })
            .catch((error: unknown) => {
                setStatus("");
                setEditError(purchaseErrorMessage(error, "Impossible de modifier le panier."));
            });
    }

    function applyPromo(code: string) {
        api<ValidatedPromoCodeDto>("/promo-codes/validate", {
            method: "POST",
            body: { code } satisfies ValidatePromoCodeInput,
        })
            .then((valid) => {
                setPromo(valid);
                setPromoError(undefined);
            })
            .catch((error: unknown) =>
                setPromoError(purchaseErrorMessage(error, "Code promo invalide.")),
            );
    }

    return (
        <CartView
            cart={cart}
            wallet={me.data?.wallet}
            promo={promo}
            promoError={promoError}
            status={status}
            editError={editError}
            onQuantity={({ productId, name }, quantity) =>
                edit(
                    api<CartDto>(`/cart/items/${productId}`, {
                        method: "PATCH",
                        body: { quantity } satisfies UpdateCartItemInput,
                    }),
                    `Quantité de ${name} mise à jour.`,
                )
            }
            onRemove={({ productId, name }) =>
                edit(
                    api<CartDto>(`/cart/items/${productId}`, { method: "DELETE" }),
                    `${name} retiré de votre panier.`,
                )
            }
            onApplyPromo={applyPromo}
            onClearPromo={() => setPromo(undefined)}
        />
    );
}
