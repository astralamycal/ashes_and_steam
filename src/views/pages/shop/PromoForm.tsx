import { useEffect, useRef, type FormEvent } from "react";
import Button from "../../components/ui/Button.tsx";
import Field from "../../components/ui/Field.tsx";
import { formatCopper } from "../../utils/money.ts";
import type { Promo } from "../../api/shopTypes.ts";

type PromoFormProps = {
    promo?: Promo;
    discount: string;
    error?: string;
    onApply: (code: string) => void;
    onClear: () => void;
};

export default function PromoForm({ promo, discount, error, onApply, onClear }: PromoFormProps) {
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
