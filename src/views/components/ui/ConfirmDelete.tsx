import Button from "./Button.tsx";
import Modal from "./Modal.tsx";

type ConfirmDeleteProps = {
    // Nom de l'élément à supprimer ; `null` ferme la fenêtre.
    target: string | null;
    onConfirm: () => void;
    onClose: () => void;
    // Verbe du bouton et du message (« Supprimer » par défaut).
    verb?: string;
    // Remplace le message par défaut.
    message?: string;
};

export default function ConfirmDelete({
    target,
    onConfirm,
    onClose,
    verb = "Supprimer",
    message,
}: ConfirmDeleteProps) {
    return (
        <Modal title={`Confirmer : ${verb.toLowerCase()}`} open={target !== null} onClose={onClose}>
            <p>{message ?? `${verb} « ${target} » ? Cette action est irréversible.`}</p>
            <Button
                className="button-danger"
                onClick={() => {
                    onConfirm();
                    onClose();
                }}
            >
                {verb}
            </Button>
        </Modal>
    );
}
