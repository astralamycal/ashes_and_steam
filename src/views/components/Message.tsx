import { useEffect } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import "../assets/styles/Message.css";

type MessageProps = {
    variant: "success" | "error" | "empty";
    children: ReactNode;
};

export default function Message({ variant, children }: MessageProps) {
    return (
        <div
            className={`message message-${variant}`}
            role={variant === "error" ? "alert" : "status"}
        >
            {children}
        </div>
    );
}

type MessageConfirmationProps = {
    sent: boolean;
    email: string;
    onClose: () => void;
};

export function MessageConfirmation({ sent, email, onClose }: MessageConfirmationProps) {
    const navigate = useNavigate();

    useEffect(() => {
        if (!sent) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [sent, onClose]);

    if (!sent) {
        return null;
    }

    function handleBackHome() {
        onClose();
        navigate("/");
    }

    return (
        <div className="message-confirmation-backdrop" onClick={onClose}>
            <div
                className="message-confirmation-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="message-confirmation-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="message-confirmation-icon" aria-hidden="true" />

                <h3 className="message-confirmation-title" id="message-confirmation-title">
                    Merci pour votre message
                </h3>

                <p className="message-confirmation-copy">
                    L'envoi par e-mail n'est pas encore configuré. Adresse indiquée : {email}.
                </p>

                <button type="button" onClick={handleBackHome}>
                    Retour à l'accueil
                </button>
            </div>
        </div>
    );
}
