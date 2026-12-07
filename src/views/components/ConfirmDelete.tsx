import Button from "./Button.tsx";
import Modal from "./Modal.tsx";

type ConfirmDeleteProps = {
    // Nom de l'élément à supprimer ; `null` ferme la fenêtre.
    target: string | null;
    onConfirm: () => void;
    onClose: () => void;
};

export default function ConfirmDelete({ target, onConfirm, onClose }: ConfirmDeleteProps) {
    return (
        <Modal title="Confirmer la suppression" open={target !== null} onClose={onClose}>
            <p>Supprimer « {target} » ? Cette action est irréversible.</p>
            <Button
                className="button-danger"
                onClick={() => {
                    onConfirm();
                    onClose();
                }}
            >
                Supprimer
            </Button>
        </Modal>
    );
}
