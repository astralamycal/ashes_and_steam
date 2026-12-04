import Button from "./Button.tsx";
import Field from "./Field.tsx";

type QuantityInputProps = {
    label: string;
    // En texte : le champ doit pouvoir être vidé pendant la saisie.
    value: string;
    max: number;
    onChange: (value: string) => void;
};

export default function QuantityInput({ label, value, max, onChange }: QuantityInputProps) {
    const step = (delta: number) =>
        onChange(String(Math.min(max, Math.max(1, Math.trunc(Number(value)) + delta))));

    return (
        <div className="quantity">
            <Button
                variant="secondary"
                aria-label={`Decrease ${label.toLowerCase()}`}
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
                onChange={(event) => onChange(event.target.value)}
            />
            <Button
                variant="secondary"
                aria-label={`Increase ${label.toLowerCase()}`}
                disabled={Number(value) >= max}
                onClick={() => step(1)}
            >
                +
            </Button>
        </div>
    );
}
