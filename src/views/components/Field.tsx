import { useId, type ComponentProps } from "react";

type FieldProps = { label: string; error?: string } & (
    | ({ multiline?: false } & ComponentProps<"input">)
    | ({ multiline: true } & ComponentProps<"textarea">)
);

export default function Field({ label, error, ...control }: FieldProps) {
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
        input = <input {...props} {...shared} className={controlClass} />;
    }

    return (
        <div className="field">
            <label className="field-label" htmlFor={id}>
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
