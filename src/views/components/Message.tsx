import { useEffect } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";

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
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 1000,
                display: "grid",
                placeItems: "center",
                backgroundColor: "rgba(0, 0, 0, 0.6)",
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="message-confirmation-title"
                onClick={(event) => event.stopPropagation()}
                style={{
                    display: "grid",
                    justifyItems: "center",
                    gap: "16px",
                    width: "min(480px, 90vw)",
                    padding: "32px",
                    backgroundColor: "#ffffff",
                    color: "#000000",
                    textAlign: "center",
                }}
            >
                <div
                    aria-hidden="true"
                    style={{
                        width: "48px",
                        height: "48px",
                        border: "1px solid currentColor",
                        borderRadius: "50%",
                    }}
                />

                <h3 id="message-confirmation-title" style={{ margin: 0 }}>
                    Message envoyé
                </h3>

                <p style={{ margin: 0 }}>Une copie a été envoyée à {email}.</p>

                <button type="button" onClick={handleBackHome}>
                    Retour à l'accueil
                </button>
            </div>
        </div>
    );
}
