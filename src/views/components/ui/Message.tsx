import type { ReactNode } from "react";
import "../../assets/styles/Message.css";

type MessageProps = {
    variant: "success" | "error" | "empty";
    children: ReactNode;
    className?: string;
};

export default function Message({ variant, children, className = "" }: MessageProps) {
    return (
        <div
            className={`message message-${variant}${className ? ` ${className}` : ""}`}
            role={variant === "error" ? "alert" : "status"}
        >
            {children}
        </div>
    );
}
