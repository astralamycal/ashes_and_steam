import { useId, type ComponentProps, type MouseEvent } from "react";

// « hideLabel » : libellé gardé pour les lecteurs d'écran quand un en-tête de colonne le montre déjà.
type FieldProps = { label: string; error?: string; hideLabel?: boolean } & (
    | ({ multiline?: false } & ComponentProps<"input">)
    | ({ multiline: true } & ComponentProps<"textarea">)
);

// Champs de date et d'heure : un clic n'importe où dans le champ ouvre le calendrier du
// navigateur, pas seulement sur sa petite icône.
const PICKERS = new Set(["date", "time", "datetime-local", "month", "week"]);

function openPicker(event: MouseEvent<HTMLInputElement>) {
    try {
        event.currentTarget.showPicker();
    } catch {
        // Navigateur sans showPicker ou champ en lecture seule : le clic garde son effet habituel.
    }
}

export default function Field({ label, error, hideLabel = false, ...control }: FieldProps) {
    const generatedId = useId();
    const id = control.id ?? generatedId;
    const errorId = `${id}-error`;
    const shared = {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
    };

    const controlClass = control.className ? `field-control ${control.className}` : "field-control";

    let input;
    if (control.multiline) {
        const { multiline: _, ...props } = control;
        input = <textarea {...props} {...shared} className={controlClass} />;
    } else {
        const { multiline: _, ...props } = control;
        const onClick = PICKERS.has(props.type ?? "")
            ? (event: MouseEvent<HTMLInputElement>) => {
                  props.onClick?.(event);
                  openPicker(event);
              }
            : props.onClick;
        input = <input {...props} {...shared} className={controlClass} onClick={onClick} />;
    }

    return (
        <div className="field">
            <label
                className={hideLabel ? "field-label visually-hidden" : "field-label"}
                htmlFor={id}
            >
                {label}
            </label>
            {input}
            {error && (
                <p className="field-error" id={errorId}>
                    {error}
                </p>
            )}
        </div>
    );
}
