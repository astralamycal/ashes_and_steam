import { useState, type ComponentProps } from "react";
import Button from "./Button.tsx";
import Field from "./Field.tsx";

type PasswordFieldProps = Omit<ComponentProps<"input">, "type"> & {
    label: string;
    error?: string;
};

export default function PasswordField(props: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="password-field">
            <Field {...props} type={visible ? "text" : "password"} />
            <Button
                variant="secondary"
                className="password-toggle"
                onClick={() => setVisible(!visible)}
            >
                {visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            </Button>
        </div>
    );
}
