import Button from "./Button.tsx";
import Modal from "./Modal.tsx";

type ConfirmDeleteProps = {
    // Nom de l'élément à supprimer ; `null` ferme la fenêtre.
    target: string | null;
    onConfirm: () => void;
    onClose: () => void;
    // Verbe du bouton et du message (« Supprimer » par défaut, « Bannir » pour un compte).
    verb?: string;
};

export default function ConfirmDelete({
    target,
    onConfirm,
    onClose,
    verb = "Supprimer",
}: ConfirmDeleteProps) {
    return (
        <Modal title={`Confirmer : ${verb.toLowerCase()}`} open={target !== null} onClose={onClose}>
            <p>
                {verb} « {target} » ? Cette action est irréversible.
            </p>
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
