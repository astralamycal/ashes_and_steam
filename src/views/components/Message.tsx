import type { ReactNode } from "react";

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
