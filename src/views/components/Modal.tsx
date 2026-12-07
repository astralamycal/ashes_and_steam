import { useEffect, useId, useRef, type ReactNode } from "react";
import Button from "./Button.tsx";

type ModalProps = {
    title: string;
    open: boolean;
    onClose: () => void;
    children: ReactNode;
};

export default function Modal({ title, open, onClose, children }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    // showModal() fournit le piège à focus, la touche Échap et le retour du focus.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (open && !dialog?.open) {
            dialog?.showModal();
        } else if (!open) {
            dialog?.close();
        }
    }, [open]);

    return (
        <dialog className="modal" ref={dialogRef} onClose={onClose} aria-labelledby={titleId}>
            <h2 id={titleId}>{title}</h2>
            {children}
            <Button variant="secondary" onClick={() => dialogRef.current?.close()}>
                Fermer
            </Button>
        </dialog>
    );
}
