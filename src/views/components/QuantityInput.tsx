import { useRef } from "react";
import Button from "./Button.tsx";
import Field from "./Field.tsx";

type QuantityInputProps = {
    label: string;
    // En texte : le champ doit pouvoir être vidé pendant la saisie.
    value: string;
    max: number;
    error?: string;
    hideLabel?: boolean;
    onChange: (value: string) => void;
};

export default function QuantityInput({
    label,
    value,
    max,
    error,
    hideLabel,
    onChange,
}: QuantityInputProps) {
    const wrapper = useRef<HTMLDivElement>(null);
    const step = (delta: number) => {
        const next = Math.min(max, Math.max(1, Math.trunc(Number(value)) + delta));
        onChange(String(next));
        // Le bouton qui atteint la limite se désactive : le focus passe au champ plutôt que de se perdre.
        if (next === 1 || next === max) wrapper.current?.querySelector("input")?.focus();
    };

    return (
        <div className="quantity" ref={wrapper}>
            <Button
                variant="secondary"
                aria-label={`Diminuer ${label.toLowerCase()}`}
                disabled={Number(value) <= 1}
                onClick={() => step(-1)}
            >
                −
            </Button>
            <Field
                label={label}
                type="number"
                name="quantity"
                min={1}
                max={max}
                step={1}
                required
                value={value}
                error={error}
                hideLabel={hideLabel}
                onChange={(event) => onChange(event.target.value)}
            />
            <Button
                variant="secondary"
                aria-label={`Augmenter ${label.toLowerCase()}`}
                disabled={Number(value) >= max}
                onClick={() => step(1)}
            >
                +
            </Button>
        </div>
    );
}
