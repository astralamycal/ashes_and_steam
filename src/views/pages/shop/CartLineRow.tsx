import { useState } from "react";
import { Link } from "react-router";
import Button from "../../components/ui/Button.tsx";
import QuantityInput from "../../components/ui/QuantityInput.tsx";
import { formatCopper } from "../../utils/money.ts";
import type { CartLine } from "../../api/shopTypes.ts";

type CartLineRowProps = {
    line: CartLine;
    onQuantity: (line: CartLine, quantity: number) => void;
    onRemove: () => void;
};

export default function CartLineRow({ line, onQuantity, onRemove }: CartLineRowProps) {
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
