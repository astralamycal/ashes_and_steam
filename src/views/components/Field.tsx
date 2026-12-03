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

    let input;
    if (control.multiline) {
        const { multiline: _, ...props } = control;
        input = <textarea className="field-control" {...props} {...shared} />;
    } else {
        const { multiline: _, ...props } = control;
        input = <input className="field-control" {...props} {...shared} />;
    }

    return (
        <div className="field" style={{ display: "grid", gap: "8px" }}>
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
