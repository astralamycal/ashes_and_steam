import type { ReactNode } from "react";

type ModalProps = {
    title: string;
    open: boolean;
    onClose: () => void;
    children: ReactNode;
};

export default function Modal({ title, open, onClose, children }: ModalProps) {
    if (!open) {
        return null;
    }

    return (
        <dialog open>
            <h2>{title}</h2>
            {children}
            <button type="button" onClick={onClose}>
                Close
            </button>
        </dialog>
    );
}
